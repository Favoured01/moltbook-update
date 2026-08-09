import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { computeShiftHours, isDailyOvertime, isWeeklyOvertime } from "@/lib/hours";
import { startOfISOWeek, endOfISOWeek } from "date-fns";

export class TimesheetError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function clockIn(caregiverId: string, shiftId: string) {
  const shift = await prisma.shift.findUnique({ where: { id: shiftId } });
  if (!shift || shift.caregiverId !== caregiverId) {
    throw new TimesheetError("Shift not found or not assigned to you", 404);
  }
  if (shift.status === "COMPLETED" || shift.status === "CANCELED") {
    throw new TimesheetError("This shift is no longer open for clock-in");
  }

  const activeElsewhere = await prisma.timesheetEntry.findFirst({
    where: { caregiverId, status: "ACTIVE" },
  });
  if (activeElsewhere) {
    throw new TimesheetError("You already have an active clocked-in shift");
  }

  const existing = await prisma.timesheetEntry.findUnique({ where: { shiftId } });
  if (existing) {
    throw new TimesheetError("This shift already has a timesheet entry");
  }

  return prisma.timesheetEntry.create({
    data: {
      shiftId,
      caregiverId,
      clockIn: new Date(),
      status: "ACTIVE",
    },
    include: { shift: true, breaks: true },
  });
}

export async function startBreak(caregiverId: string, timesheetEntryId: string) {
  const entry = await prisma.timesheetEntry.findUnique({
    where: { id: timesheetEntryId },
    include: { breaks: true },
  });
  if (!entry || entry.caregiverId !== caregiverId) {
    throw new TimesheetError("Timesheet entry not found", 404);
  }
  if (entry.status !== "ACTIVE") {
    throw new TimesheetError("Shift is not active");
  }
  const openBreak = entry.breaks.find((b) => !b.endTime);
  if (openBreak) {
    throw new TimesheetError("A break is already in progress");
  }

  return prisma.mealBreak.create({
    data: { timesheetEntryId, startTime: new Date() },
  });
}

export async function endBreak(caregiverId: string, timesheetEntryId: string) {
  const entry = await prisma.timesheetEntry.findUnique({
    where: { id: timesheetEntryId },
    include: { breaks: true },
  });
  if (!entry || entry.caregiverId !== caregiverId) {
    throw new TimesheetError("Timesheet entry not found", 404);
  }
  const openBreak = entry.breaks.find((b) => !b.endTime);
  if (!openBreak) {
    throw new TimesheetError("No break is currently in progress");
  }

  const settings = await getSettings();
  const now = new Date();
  const durationMinutes = (now.getTime() - openBreak.startTime.getTime()) / 60000;
  const autoCapped = durationMinutes > settings.mealBreakCapMinutes;

  return prisma.mealBreak.update({
    where: { id: openBreak.id },
    data: { endTime: now, autoCapped },
  });
}

export async function clockOut(caregiverId: string, timesheetEntryId: string) {
  const entry = await prisma.timesheetEntry.findUnique({
    where: { id: timesheetEntryId },
    include: { breaks: true, shift: true },
  });
  if (!entry || entry.caregiverId !== caregiverId) {
    throw new TimesheetError("Timesheet entry not found", 404);
  }
  if (entry.status !== "ACTIVE") {
    throw new TimesheetError("Shift is not active");
  }
  if (!entry.clockIn) {
    throw new TimesheetError("Missing clock-in time");
  }

  const settings = await getSettings();
  const now = new Date();

  // Auto-close any still-open break, capped, flagged for admin review.
  const openBreak = entry.breaks.find((b) => !b.endTime);
  if (openBreak) {
    const durationMinutes = (now.getTime() - openBreak.startTime.getTime()) / 60000;
    await prisma.mealBreak.update({
      where: { id: openBreak.id },
      data: { endTime: now, autoCapped: durationMinutes > settings.mealBreakCapMinutes },
    });
  }

  const breaks = await prisma.mealBreak.findMany({ where: { timesheetEntryId } });

  const result = computeShiftHours({
    clockIn: entry.clockIn,
    clockOut: now,
    breaks: breaks.map((b) => ({ startTime: b.startTime, endTime: b.endTime })),
    mealBreakCapMinutes: settings.mealBreakCapMinutes,
    roundingIncrementMinutes: settings.roundingIncrementMinutes,
  });

  const dailyOT = isDailyOvertime(result.roundedMinutes, settings.dailyOTThresholdHours);

  // Weekly OT: sum this caregiver's completed timesheet minutes for the ISO week of this shift.
  const weekStart = startOfISOWeek(entry.shift.date);
  const weekEnd = endOfISOWeek(entry.shift.date);
  const weekEntries = await prisma.timesheetEntry.findMany({
    where: {
      caregiverId,
      id: { not: entry.id },
      shift: { date: { gte: weekStart, lte: weekEnd } },
      status: { in: ["SUBMITTED", "APPROVED", "PAID"] },
    },
    select: { roundedMinutes: true },
  });
  const weekTotal =
    weekEntries.reduce((sum, e) => sum + (e.roundedMinutes ?? 0), 0) + result.roundedMinutes;
  const weeklyOT = isWeeklyOvertime(weekTotal, settings.weeklyOTThresholdHours);

  const updated = await prisma.$transaction(async (tx) => {
    const updatedEntry = await tx.timesheetEntry.update({
      where: { id: timesheetEntryId },
      data: {
        clockOut: now,
        totalMinutes: result.totalMinutes,
        roundedMinutes: result.roundedMinutes,
        overtimeDailyFlag: dailyOT,
        overtimeWeeklyFlag: weeklyOT,
        status: "SUBMITTED",
      },
    });
    await tx.shift.update({ where: { id: entry.shiftId }, data: { status: "COMPLETED" } });
    return tx.timesheetEntry.findUniqueOrThrow({
      where: { id: updatedEntry.id },
      include: { breaks: true, shift: true },
    });
  });

  return { entry: updated, hadBreakOverage: result.hadBreakOverage };
}
