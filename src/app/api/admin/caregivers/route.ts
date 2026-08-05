import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, AuthError, hashSecret } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCurrentRate } from "@/lib/rates";

export async function GET() {
  try {
    await requireAdmin();
    const caregivers = await prisma.caregiver.findMany({
      include: { facilities: { include: { facility: true } } },
      orderBy: { name: "asc" },
    });
    const withRates = await Promise.all(
      caregivers.map(async (c) => ({
        ...c,
        pinHash: undefined,
        currentRate: (await getCurrentRate(c.id))?.hourlyRate ?? null,
      }))
    );
    return NextResponse.json({ caregivers: withRates });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}

const createSchema = z.object({
  name: z.string().min(1),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  pin: z.string().min(4).max(12),
  facilityIds: z.array(z.string()).default([]),
  hourlyRate: z.number().positive().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }
    const { name, phone, email, pin, facilityIds, hourlyRate } = parsed.data;

    const caregiver = await prisma.caregiver.create({
      data: {
        name,
        phone: phone || null,
        email: email || null,
        pinHash: await hashSecret(pin),
        facilities: { create: facilityIds.map((facilityId) => ({ facilityId })) },
        ...(hourlyRate
          ? { payRates: { create: [{ hourlyRate, setById: session.id }] } }
          : {}),
      },
      include: { facilities: { include: { facility: true } } },
    });

    return NextResponse.json({ caregiver });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
