import { NextResponse } from "next/server";
import { requireCaregiver, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const session = await requireCaregiver();
    const facilities = await prisma.caregiverFacility.findMany({
      where: { caregiverId: session.id },
      select: { facilityId: true },
    });
    const facilityIds = facilities.map((f) => f.facilityId);

    const shifts = await prisma.shift.findMany({
      where: {
        status: "OPEN",
        facilityId: facilityIds.length ? { in: facilityIds } : undefined,
      },
      include: { facility: true },
      orderBy: { startTime: "asc" },
    });

    return NextResponse.json({ shifts });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
