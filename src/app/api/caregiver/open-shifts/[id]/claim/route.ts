import { NextRequest, NextResponse } from "next/server";
import { requireCaregiver, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireCaregiver();
    const { id } = await params;

    const shift = await prisma.shift.findUnique({ where: { id } });
    if (!shift) return NextResponse.json({ error: "Shift not found" }, { status: 404 });

    const eligible = await prisma.caregiverFacility.findUnique({
      where: { caregiverId_facilityId: { caregiverId: session.id, facilityId: shift.facilityId } },
    });
    if (!eligible) {
      return NextResponse.json({ error: "Not eligible for this facility" }, { status: 403 });
    }

    // Atomic first-come claim: the WHERE guard (status: OPEN) means only one
    // concurrent request can succeed even if two caregivers tap claim at once.
    const result = await prisma.shift.updateMany({
      where: { id, status: "OPEN", caregiverId: null },
      data: { status: "ASSIGNED", caregiverId: session.id, claimedAt: new Date() },
    });

    if (result.count === 0) {
      return NextResponse.json({ error: "This shift was just claimed by someone else" }, { status: 409 });
    }

    const updated = await prisma.shift.findUnique({ where: { id }, include: { facility: true } });
    return NextResponse.json({ shift: updated });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
