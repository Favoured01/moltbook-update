import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireCaregiver, AuthError } from "@/lib/auth";
import { clockIn, TimesheetError } from "@/lib/timesheet";

const schema = z.object({ shiftId: z.string().min(1) });

export async function POST(req: NextRequest) {
  try {
    const session = await requireCaregiver();
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

    const entry = await clockIn(session.id, parsed.data.shiftId);
    return NextResponse.json({ entry });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    if (e instanceof TimesheetError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
