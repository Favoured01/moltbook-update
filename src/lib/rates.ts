import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

/** Returns the caregiver's currently active pay rate (effectiveTo === null), if any. */
export async function getCurrentRate(caregiverId: string) {
  return prisma.payRate.findFirst({
    where: { caregiverId, effectiveTo: null },
    orderBy: { effectiveFrom: "desc" },
  });
}

/**
 * Returns the rate that was in effect at a given point in time (for historical payroll).
 * Falls back to the caregiver's earliest recorded rate if `at` predates every rate on
 * file — this covers same-day shifts entered before the day's rate record was created.
 */
export async function getRateAt(caregiverId: string, at: Date) {
  const match = await prisma.payRate.findFirst({
    where: {
      caregiverId,
      effectiveFrom: { lte: at },
      OR: [{ effectiveTo: null }, { effectiveTo: { gt: at } }],
    },
    orderBy: { effectiveFrom: "desc" },
  });
  if (match) return match;

  return prisma.payRate.findFirst({
    where: { caregiverId },
    orderBy: { effectiveFrom: "asc" },
  });
}

/** Sets a new current rate for a caregiver, closing out the previous one. Preserves history. */
export async function setCaregiverRate(params: {
  caregiverId: string;
  hourlyRate: number;
  setById: string;
}) {
  const { caregiverId, hourlyRate, setById } = params;
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const current = await tx.payRate.findFirst({
      where: { caregiverId, effectiveTo: null },
      orderBy: { effectiveFrom: "desc" },
    });

    if (current) {
      await tx.payRate.update({
        where: { id: current.id },
        data: { effectiveTo: now },
      });
    }

    const created = await tx.payRate.create({
      data: {
        caregiverId,
        hourlyRate,
        effectiveFrom: now,
        setById,
      },
    });

    await logAudit({
      entityType: "Caregiver",
      entityId: caregiverId,
      action: "RATE_CHANGED",
      field: "hourlyRate",
      oldValue: current ? String(current.hourlyRate) : null,
      newValue: String(hourlyRate),
      performedById: setById,
    });

    return created;
  });
}
