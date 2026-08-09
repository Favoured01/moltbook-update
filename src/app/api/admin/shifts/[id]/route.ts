import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

const updateSchema = z.object({
  caregiverId: z.string().nullable().optional(),
  status: z.enum(["OPEN", "ASSIGNED", "COMPLETED", "CANCELED"]).optional(),
  notes: z.string().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdmin();
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

    const existing = await prisma.shift.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const data: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.caregiverId !== undefined && parsed.data.status === undefined) {
      data.status = parsed.data.caregiverId ? "ASSIGNED" : "OPEN";
      if (parsed.data.caregiverId) data.claimedAt = new Date();
    }

    const shift = await prisma.shift.update({
      where: { id },
      data,
      include: {
        facility: true,
        caregiver: { select: { id: true, name: true, phone: true, email: true, active: true } },
      },
    });

    if (parsed.data.caregiverId !== undefined && parsed.data.caregiverId !== existing.caregiverId) {
      await logAudit({
        entityType: "Shift",
        entityId: id,
        action: "REASSIGNED",
        field: "caregiverId",
        oldValue: existing.caregiverId,
        newValue: parsed.data.caregiverId,
        performedById: session.id,
      });
    }
    if (parsed.data.status === "CANCELED") {
      await logAudit({
        entityType: "Shift",
        entityId: id,
        action: "CANCELED",
        performedById: session.id,
      });
    }

    return NextResponse.json({ shift });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
