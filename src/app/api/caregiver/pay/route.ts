import { NextResponse } from "next/server";
import { requireCaregiver, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCurrentRate, getRateAt } from "@/lib/rates";
import { minutesToHours } from "@/lib/hours";

export async function GET() {
  try {
    const session = await requireCaregiver();
    const currentRate = await getCurrentRate(session.id);

    const entries = await prisma.timesheetEntry.findMany({
      where: { caregiverId: session.id, status: { in: ["APPROVED", "PAID"] } },
      include: { shift: { include: { facility: true } } },
      orderBy: { clockIn: "desc" },
      take: 60,
    });

    const rows = await Promise.all(
      entries.map(async (entry) => {
        const rate = await getRateAt(session.id, entry.shift.date);
        const hours = minutesToHours(entry.roundedMinutes ?? 0);
        return {
          id: entry.id,
          date: entry.shift.date,
          facility: entry.shift.facility.name,
          hours,
          rate: rate?.hourlyRate ?? null,
          amount: rate ? Math.round(hours * rate.hourlyRate * 100) / 100 : null,
          status: entry.status,
        };
      })
    );

    return NextResponse.json({ hourlyRate: currentRate?.hourlyRate ?? null, entries: rows });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
