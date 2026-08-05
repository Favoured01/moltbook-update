import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const facilityId = searchParams.get("facilityId") ?? undefined;
    const status = searchParams.get("status") ?? undefined;

    const shifts = await prisma.shift.findMany({
      where: {
        facilityId: facilityId || undefined,
        status: (status as "OPEN" | "ASSIGNED" | "COMPLETED" | "CANCELED" | null) || undefined,
      },
      include: {
        facility: true,
        caregiver: { select: { id: true, name: true, phone: true, email: true, active: true } },
        timesheet: true,
      },
      orderBy: { startTime: "desc" },
      take: 200,
    });
    return NextResponse.json({ shifts });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}

const createSchema = z.object({
  facilityId: z.string().min(1),
  date: z.string().min(1),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  notes: z.string().optional(),
  caregiverId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }
    const { facilityId, date, startTime, endTime, notes, caregiverId } = parsed.data;

    const startDateTime = new Date(`${date}T${startTime}:00`);
    const endDateTime = new Date(`${date}T${endTime}:00`);
    if (isNaN(startDateTime.getTime()) || isNaN(endDateTime.getTime()) || endDateTime <= startDateTime) {
      return NextResponse.json({ error: "Invalid date/time range" }, { status: 400 });
    }

    const shift = await prisma.shift.create({
      data: {
        facilityId,
        date: new Date(`${date}T00:00:00`),
        startTime: startDateTime,
        endTime: endDateTime,
        notes: notes || null,
        caregiverId: caregiverId || null,
        status: caregiverId ? "ASSIGNED" : "OPEN",
        claimedAt: caregiverId ? new Date() : null,
      },
      include: {
        facility: true,
        caregiver: { select: { id: true, name: true, phone: true, email: true, active: true } },
      },
    });

    return NextResponse.json({ shift });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
