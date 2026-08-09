import { NextResponse } from "next/server";
import { requireCaregiver, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCurrentRate } from "@/lib/rates";

export async function GET() {
  try {
    const session = await requireCaregiver();

    const activeEntry = await prisma.timesheetEntry.findFirst({
      where: { caregiverId: session.id, status: "ACTIVE" },
      include: { shift: { include: { facility: true } }, breaks: true },
    });

    const now = new Date();
    const upcomingShifts = await prisma.shift.findMany({
      where: {
        caregiverId: session.id,
        status: "ASSIGNED",
        date: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) },
      },
      include: { facility: true },
      orderBy: { startTime: "asc" },
      take: 5,
    });

    const rate = await getCurrentRate(session.id);

    return NextResponse.json({
      caregiver: { id: session.id, name: session.name },
      activeEntry,
      upcomingShifts,
      hourlyRate: rate?.hourlyRate ?? null,
    });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
