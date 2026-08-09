import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { getSettings } from "@/lib/settings";
import { computeShiftHours, isDailyOvertime, isWeeklyOvertime } from "@/lib/hours";
import { startOfISOWeek, endOfISOWeek } from "date-fns";

const updateSchema = z.object({
  clockIn: z.string().datetime().optional(),
  clockOut: z.string().datetime().optional(),
  reason: z.string().min(3, "A reason is required for manual time corrections"),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdmin();
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const entry = await prisma.timesheetEntry.findUnique({
      where: { id },
      include: { breaks: true, shift: true },
    });
    if (!entry) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (entry.status === "PAID") {
      return NextResponse.json({ error: "Cannot edit a timesheet that has already been paid" }, { status: 400 });
    }

    const newClockIn = parsed.data.clockIn ? new Date(parsed.data.clockIn) : entry.clockIn;
    const newClockOut = parsed.data.clockOut ? new Date(parsed.data.clockOut) : entry.clockOut;
    if (!newClockIn || !newClockOut) {
      return NextResponse.json({ error: "Both clock-in and clock-out are required" }, { status: 400 });
    }
    if (newClockOut <= newClockIn) {
      return NextResponse.json({ error: "Clock-out must be after clock-in" }, { status: 400 });
    }

    const settings = await getSettings();
    const result = computeShiftHours({
      clockIn: newClockIn,
      clockOut: newClockOut,
      breaks: entry.breaks.map((b) => ({ startTime: b.startTime, endTime: b.endTime })),
      mealBreakCapMinutes: settings.mealBreakCapMinutes,
      roundingIncrementMinutes: settings.roundingIncrementMinutes,
    });
    const dailyOT = isDailyOvertime(result.roundedMinutes, settings.dailyOTThresholdHours);

    const weekStart = startOfISOWeek(entry.shift.date);
    const weekEnd = endOfISOWeek(entry.shift.date);
    const weekEntries = await prisma.timesheetEntry.findMany({
      where: {
        caregiverId: entry.caregiverId,
        id: { not: entry.id },
        shift: { date: { gte: weekStart, lte: weekEnd } },
        status: { in: ["SUBMITTED", "APPROVED", "PAID"] },
      },
      select: { roundedMinutes: true },
    });
    const weekTotal = weekEntries.reduce((s, e) => s + (e.roundedMinutes ?? 0), 0) + result.roundedMinutes;
    const weeklyOT = isWeeklyOvertime(weekTotal, settings.weeklyOTThresholdHours);

    const updated = await prisma.timesheetEntry.update({
      where: { id },
      data: {
        clockIn: newClockIn,
        clockOut: newClockOut,
        totalMinutes: result.totalMinutes,
        roundedMinutes: result.roundedMinutes,
        overtimeDailyFlag: dailyOT,
        overtimeWeeklyFlag: weeklyOT,
      },
      include: { breaks: true, shift: { include: { facility: true } }, caregiver: true },
    });

    if (parsed.data.clockIn && entry.clockIn?.toISOString() !== newClockIn.toISOString()) {
      await logAudit({
        entityType: "TimesheetEntry",
        entityId: id,
        action: "TIME_CORRECTED",
        field: "clockIn",
        oldValue: entry.clockIn?.toISOString() ?? null,
        newValue: newClockIn.toISOString(),
        reason: parsed.data.reason,
        performedById: session.id,
      });
    }
    if (parsed.data.clockOut && entry.clockOut?.toISOString() !== newClockOut.toISOString()) {
      await logAudit({
        entityType: "TimesheetEntry",
        entityId: id,
        action: "TIME_CORRECTED",
        field: "clockOut",
        oldValue: entry.clockOut?.toISOString() ?? null,
        newValue: newClockOut.toISOString(),
        reason: parsed.data.reason,
        performedById: session.id,
      });
    }

    return NextResponse.json({ entry: { ...updated, caregiver: { ...updated.caregiver, pinHash: undefined } } });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
