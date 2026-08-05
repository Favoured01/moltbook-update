import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, verifySecret } from "@/lib/auth";

const schema = z.object({
  caregiverId: z.string().min(1),
  pin: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const caregiver = await prisma.caregiver.findUnique({
    where: { id: parsed.data.caregiverId },
  });
  if (!caregiver || !caregiver.active) {
    return NextResponse.json({ error: "Invalid caregiver or PIN" }, { status: 401 });
  }

  const valid = await verifySecret(parsed.data.pin, caregiver.pinHash);
  if (!valid) {
    return NextResponse.json({ error: "Invalid caregiver or PIN" }, { status: 401 });
  }

  await createSession({ role: "CAREGIVER", id: caregiver.id, name: caregiver.name });
  return NextResponse.json({ ok: true });
}
