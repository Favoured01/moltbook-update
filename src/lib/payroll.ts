import { prisma } from "@/lib/db";
import { getRateAt } from "@/lib/rates";
import { minutesToHours } from "@/lib/hours";
import { logAudit } from "@/lib/audit";

export async function getOrCreatePayPeriod(startDate: Date, endDate: Date, label: string) {
  const existing = await prisma.payPeriod.findFirst({
    where: { startDate, endDate },
  });
  if (existing) return existing;
  return prisma.payPeriod.create({ data: { startDate, endDate, label } });
}

/** Creates PayrollLine rows for every APPROVED timesheet entry in range not yet on a payroll line. */
export async function generatePayrollLines(payPeriodId: string, startDate: Date, endDate: Date) {
  const entries = await prisma.timesheetEntry.findMany({
    where: {
      status: "APPROVED",
      payrollLine: null,
      shift: { date: { gte: startDate, lte: endDate } },
    },
    include: { shift: true },
  });

  const created = [];
  for (const entry of entries) {
    const rate = await getRateAt(entry.caregiverId, entry.shift.date);
    const hours = minutesToHours(entry.roundedMinutes ?? 0);
    const hourlyRate = rate?.hourlyRate ?? 0;
    const line = await prisma.payrollLine.create({
      data: {
        payPeriodId,
        caregiverId: entry.caregiverId,
        timesheetEntryId: entry.id,
        hours,
        rate: hourlyRate,
        amount: Math.round(hours * hourlyRate * 100) / 100,
      },
    });
    created.push(line);
  }
  return created;
}

export async function getPayrollSummary(payPeriodId: string) {
  const lines = await prisma.payrollLine.findMany({
    where: { payPeriodId },
    include: { caregiver: true, timesheetEntry: { include: { shift: { include: { facility: true } } } } },
  });

  const byCaregiver = new Map<
    string,
    { caregiverId: string; name: string; hours: number; amount: number; lines: typeof lines; allPaid: boolean }
  >();

  for (const line of lines) {
    const existing = byCaregiver.get(line.caregiverId);
    if (existing) {
      existing.hours += line.hours;
      existing.amount += line.amount;
      existing.lines.push(line);
      existing.allPaid = existing.allPaid && line.paidStatus === "PAID";
    } else {
      byCaregiver.set(line.caregiverId, {
        caregiverId: line.caregiverId,
        name: line.caregiver.name,
        hours: line.hours,
        amount: line.amount,
        lines: [line],
        allPaid: line.paidStatus === "PAID",
      });
    }
  }

  return Array.from(byCaregiver.values()).map((v) => ({
    caregiverId: v.caregiverId,
    name: v.name,
    hours: Math.round(v.hours * 100) / 100,
    amount: Math.round(v.amount * 100) / 100,
    paidStatus: v.allPaid ? "PAID" : "UNPAID",
    shiftCount: v.lines.length,
  }));
}

export async function markCaregiverPaid(params: {
  payPeriodId: string;
  caregiverId: string;
  paid: boolean;
  markedById: string;
}) {
  const { payPeriodId, caregiverId, paid, markedById } = params;

  await prisma.$transaction(async (tx) => {
    const lines = await tx.payrollLine.findMany({ where: { payPeriodId, caregiverId } });
    await tx.payrollLine.updateMany({
      where: { payPeriodId, caregiverId },
      data: { paidStatus: paid ? "PAID" : "UNPAID", paidAt: paid ? new Date() : null, markedById },
    });
    const timesheetEntryIds = lines.map((l) => l.timesheetEntryId).filter((id): id is string => !!id);
    if (timesheetEntryIds.length) {
      await tx.timesheetEntry.updateMany({
        where: { id: { in: timesheetEntryIds } },
        data: { status: paid ? "PAID" : "APPROVED" },
      });
    }
  });

  await logAudit({
    entityType: "PayrollLine",
    entityId: `${payPeriodId}:${caregiverId}`,
    action: paid ? "MARKED_PAID" : "MARKED_UNPAID",
    performedById: markedById,
  });
}
