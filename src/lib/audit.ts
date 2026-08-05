import { prisma } from "@/lib/db";

export async function logAudit(params: {
  entityType: string;
  entityId: string;
  action: string;
  field?: string;
  oldValue?: string | null;
  newValue?: string | null;
  reason?: string | null;
  performedById?: string | null;
}) {
  await prisma.auditLog.create({
    data: {
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      field: params.field ?? null,
      oldValue: params.oldValue ?? null,
      newValue: params.newValue ?? null,
      reason: params.reason ?? null,
      performedById: params.performedById ?? null,
    },
  });
}
