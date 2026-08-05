import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, AuthError, hashSecret } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const caregiver = await prisma.caregiver.findUnique({
      where: { id },
      include: {
        facilities: { include: { facility: true } },
        payRates: { orderBy: { effectiveFrom: "desc" } },
      },
    });
    if (!caregiver) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ caregiver: { ...caregiver, pinHash: undefined } });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().nullable().optional(),
  email: z.string().email().nullable().optional(),
  active: z.boolean().optional(),
  facilityIds: z.array(z.string()).optional(),
  newPin: z.string().min(4).max(12).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdmin();
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

    const existing = await prisma.caregiver.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const { facilityIds, newPin, ...rest } = parsed.data;

    if (typeof rest.active === "boolean" && rest.active !== existing.active) {
      await logAudit({
        entityType: "Caregiver",
        entityId: id,
        action: rest.active ? "REACTIVATED" : "DEACTIVATED",
        performedById: session.id,
      });
    }

    const caregiver = await prisma.caregiver.update({
      where: { id },
      data: {
        ...rest,
        ...(newPin ? { pinHash: await hashSecret(newPin) } : {}),
        ...(facilityIds
          ? {
              facilities: {
                deleteMany: {},
                create: facilityIds.map((facilityId) => ({ facilityId })),
              },
            }
          : {}),
      },
      include: { facilities: { include: { facility: true } } },
    });

    return NextResponse.json({ caregiver: { ...caregiver, pinHash: undefined } });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
