import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") ?? undefined;
    const facilityId = searchParams.get("facilityId") ?? undefined;

    const entries = await prisma.timesheetEntry.findMany({
      where: {
        status: (status as "ACTIVE" | "SUBMITTED" | "APPROVED" | "PAID" | null) || undefined,
        shift: facilityId ? { facilityId } : undefined,
      },
      include: {
        caregiver: true,
        breaks: true,
        shift: { include: { facility: true } },
      },
      orderBy: { clockIn: "desc" },
      take: 200,
    });

    return NextResponse.json({
      entries: entries.map((e) => ({ ...e, caregiver: { ...e.caregiver, pinHash: undefined } })),
    });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
