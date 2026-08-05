import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, AuthError } from "@/lib/auth";
import { getOrCreatePayPeriod, generatePayrollLines, getPayrollSummary } from "@/lib/payroll";

const schema = z.object({
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  label: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

    const startDate = new Date(`${parsed.data.startDate}T00:00:00`);
    const endDate = new Date(`${parsed.data.endDate}T23:59:59`);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || endDate < startDate) {
      return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
    }

    const payPeriod = await getOrCreatePayPeriod(startDate, endDate, parsed.data.label);
    await generatePayrollLines(payPeriod.id, startDate, endDate);
    const summary = await getPayrollSummary(payPeriod.id);

    return NextResponse.json({ payPeriod, summary });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
