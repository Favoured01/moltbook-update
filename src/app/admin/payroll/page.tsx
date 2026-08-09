"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { Badge, Button, Card, ErrorText, Input, Label, PageHeader, Select } from "@/components/ui";

type PayPeriod = { id: string; label: string; startDate: string; endDate: string };
type SummaryRow = {
  caregiverId: string;
  name: string;
  hours: number;
  amount: number;
  paidStatus: "PAID" | "UNPAID";
  shiftCount: number;
};

export default function PayrollPage() {
  const [periods, setPeriods] = useState<PayPeriod[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState("");
  const [summary, setSummary] = useState<SummaryRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [label, setLabel] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const loadPeriods = useCallback(async () => {
    const res = await fetch("/api/admin/payroll");
    const json = await res.json();
    setPeriods(json.periods ?? []);
    if (!selectedPeriodId && json.periods?.length) {
      setSelectedPeriodId(json.periods[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadSummary = useCallback(async (periodId: string) => {
    if (!periodId) {
      setSummary([]);
      return;
    }
    const res = await fetch(`/api/admin/payroll?payPeriodId=${periodId}`);
    const json = await res.json();
    setSummary(json.summary ?? []);
  }, []);

  useEffect(() => {
    loadPeriods();
  }, [loadPeriods]);

  useEffect(() => {
    loadSummary(selectedPeriodId);
  }, [selectedPeriodId, loadSummary]);

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/payroll/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startDate, endDate, label }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not generate payroll");
        return;
      }
      setShowForm(false);
      setLabel("");
      setStartDate("");
      setEndDate("");
      await loadPeriods();
      setSelectedPeriodId(json.payPeriod.id);
      setSummary(json.summary ?? []);
    } finally {
      setBusy(false);
    }
  }

  async function togglePaid(caregiverId: string, paid: boolean) {
    setBusy(true);
    try {
      await fetch("/api/admin/payroll/mark-paid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payPeriodId: selectedPeriodId, caregiverId, paid }),
      });
      await loadSummary(selectedPeriodId);
    } finally {
      setBusy(false);
    }
  }

  const totalAmount = summary.reduce((s, r) => s + r.amount, 0);

  return (
    <div>
      <PageHeader title="Payroll" subtitle="Zelle-ready summary by pay period" />

      <div className="mb-4 flex flex-wrap gap-2 items-center">
        <Select value={selectedPeriodId} onChange={(e) => setSelectedPeriodId(e.target.value)} fullWidth={false}>
          <option value="">Select a pay period</option>
          {periods.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label} ({format(new Date(p.startDate), "MMM d")} – {format(new Date(p.endDate), "MMM d")})
            </option>
          ))}
        </Select>
        <Button fullWidth={false} onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "+ New Pay Period"}
        </Button>
        {selectedPeriodId && (
          <a
            href={`/api/admin/payroll/export?payPeriodId=${selectedPeriodId}`}
            className="text-sm font-semibold text-teal-700 underline ml-auto"
          >
            Export CSV
          </a>
        )}
      </div>

      {showForm && (
        <Card className="mb-4">
          <form onSubmit={generate} className="space-y-3">
            <div>
              <Label>Label</Label>
              <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Aug 1–15 2026" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start date</Label>
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
              </div>
              <div>
                <Label>End date</Label>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
              </div>
            </div>
            <ErrorText>{error}</ErrorText>
            <Button type="submit" disabled={busy}>
              Generate Summary
            </Button>
            <p className="text-xs text-slate-500 text-center">
              Pulls in all approved timesheets in this date range that haven&apos;t been added to a payroll yet.
            </p>
          </form>
        </Card>
      )}

      {selectedPeriodId && summary.length === 0 && (
        <p className="text-slate-500 text-sm">No approved hours in this pay period yet.</p>
      )}

      <div className="space-y-2">
        {summary.map((row) => (
          <Card key={row.caregiverId} className="!py-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-slate-900">{row.name}</p>
                <p className="text-sm text-slate-500">
                  {row.hours.toFixed(2)} hrs · {row.shiftCount} shift{row.shiftCount === 1 ? "" : "s"}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-teal-800">${row.amount.toFixed(2)}</p>
                <button
                  disabled={busy}
                  onClick={() => togglePaid(row.caregiverId, row.paidStatus !== "PAID")}
                  className="mt-1"
                >
                  <Badge tone={row.paidStatus === "PAID" ? "green" : "amber"}>
                    {row.paidStatus === "PAID" ? "Paid ✓" : "Mark as Paid"}
                  </Badge>
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {summary.length > 0 && (
        <div className="mt-4 flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-3">
          <span>Total</span>
          <span>${totalAmount.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
}
