import { NextResponse } from "next/server";
import { requireAdmin, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    await requireAdmin();
    const [openShifts, submittedTimesheets, activeCaregivers, overtimeFlags] = await Promise.all([
      prisma.shift.count({ where: { status: "OPEN" } }),
      prisma.timesheetEntry.count({ where: { status: "SUBMITTED" } }),
      prisma.caregiver.count({ where: { active: true } }),
      prisma.timesheetEntry.count({
        where: {
          status: { in: ["SUBMITTED", "APPROVED"] },
          OR: [{ overtimeDailyFlag: true }, { overtimeWeeklyFlag: true }],
        },
      }),
    ]);
    return NextResponse.json({ openShifts, submittedTimesheets, activeCaregivers, overtimeFlags });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
