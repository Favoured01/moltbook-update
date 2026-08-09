import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPayrollSummary } from "@/lib/payroll";

function csvEscape(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const payPeriodId = searchParams.get("payPeriodId");
    if (!payPeriodId) return NextResponse.json({ error: "payPeriodId is required" }, { status: 400 });

    const payPeriod = await prisma.payPeriod.findUnique({ where: { id: payPeriodId } });
    if (!payPeriod) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const summary = await getPayrollSummary(payPeriodId);

    const header = ["Caregiver", "Hours", "Amount", "Status"];
    const rows = summary.map((r) => [r.name, r.hours.toFixed(2), r.amount.toFixed(2), r.paidStatus]);
    const csv = [header, ...rows].map((r) => r.map((c) => csvEscape(String(c))).join(",")).join("\n");

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="payroll-${payPeriod.label.replace(/\s+/g, "-")}.csv"`,
      },
    });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
