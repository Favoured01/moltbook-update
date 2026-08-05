import { NextResponse } from "next/server";
import { requireCaregiver, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const session = await requireCaregiver();
    const shifts = await prisma.shift.findMany({
      where: { caregiverId: session.id, status: { in: ["ASSIGNED", "COMPLETED"] } },
      include: { facility: true, timesheet: true },
      orderBy: { startTime: "desc" },
      take: 50,
    });
    return NextResponse.json({ shifts });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
