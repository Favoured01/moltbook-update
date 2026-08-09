import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdmin();
    const { id } = await params;

    const entry = await prisma.timesheetEntry.findUnique({ where: { id } });
    if (!entry) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (entry.status !== "SUBMITTED") {
      return NextResponse.json({ error: "Only submitted timesheets can be approved" }, { status: 400 });
    }

    const updated = await prisma.timesheetEntry.update({
      where: { id },
      data: { status: "APPROVED", approvedById: session.id, approvedAt: new Date() },
    });

    await logAudit({
      entityType: "TimesheetEntry",
      entityId: id,
      action: "APPROVED",
      performedById: session.id,
    });

    return NextResponse.json({ entry: updated });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
