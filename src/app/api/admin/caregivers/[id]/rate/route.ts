import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, AuthError } from "@/lib/auth";
import { setCaregiverRate } from "@/lib/rates";

const schema = z.object({ hourlyRate: z.number().positive() });

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdmin();
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

    const rate = await setCaregiverRate({
      caregiverId: id,
      hourlyRate: parsed.data.hourlyRate,
      setById: session.id,
    });
    return NextResponse.json({ rate });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
