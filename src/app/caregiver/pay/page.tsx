"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Badge, Card, PageHeader } from "@/components/ui";

type PayRow = {
  id: string;
  date: string;
  facility: string;
  hours: number;
  rate: number | null;
  amount: number | null;
  status: "APPROVED" | "PAID";
};

export default function MyPayPage() {
  const [rate, setRate] = useState<number | null>(null);
  const [rows, setRows] = useState<PayRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/caregiver/pay")
      .then((r) => r.json())
      .then((json) => {
        setRate(json.hourlyRate ?? null);
        setRows(json.entries ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader title="My Pay" subtitle="Your rate and approved hours" />

      <Card className="mb-4">
        <p className="text-sm text-slate-500">Your current rate</p>
        <p className="text-2xl font-bold text-teal-800">
          {rate != null ? `$${rate.toFixed(2)} / hr` : "Not set — ask your admin"}
        </p>
      </Card>

      <h2 className="font-semibold text-slate-800 mb-2">Approved hours</h2>
      {loading && <p className="text-slate-500 text-sm">Loading...</p>}
      {!loading && rows.length === 0 && (
        <p className="text-slate-500 text-sm">No approved timesheets yet.</p>
      )}
      <div className="space-y-3">
        {rows.map((row) => (
          <Card key={row.id}>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-slate-900">{row.facility}</p>
                <p className="text-sm text-slate-500">{format(new Date(row.date), "EEE, MMM d")}</p>
              </div>
              <Badge tone={row.status === "PAID" ? "green" : "blue"}>{row.status}</Badge>
            </div>
            <div className="flex items-center justify-between mt-2 text-sm text-slate-600">
              <span>{row.hours.toFixed(2)} hrs</span>
              <span className="font-semibold text-slate-900">
                {row.amount != null ? `$${row.amount.toFixed(2)}` : "—"}
              </span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
