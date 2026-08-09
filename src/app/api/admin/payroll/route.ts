import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPayrollSummary } from "@/lib/payroll";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const payPeriodId = searchParams.get("payPeriodId");

    if (payPeriodId) {
      const payPeriod = await prisma.payPeriod.findUnique({ where: { id: payPeriodId } });
      const summary = payPeriod ? await getPayrollSummary(payPeriodId) : [];
      return NextResponse.json({ payPeriod, summary });
    }

    const periods = await prisma.payPeriod.findMany({ orderBy: { startDate: "desc" }, take: 30 });
    return NextResponse.json({ periods });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
