"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { Badge, Button, Card, ErrorText, Input, Label, PageHeader, Select } from "@/components/ui";

type Entry = {
  id: string;
  clockIn: string | null;
  clockOut: string | null;
  totalMinutes: number | null;
  roundedMinutes: number | null;
  overtimeDailyFlag: boolean;
  overtimeWeeklyFlag: boolean;
  status: "ACTIVE" | "SUBMITTED" | "APPROVED" | "PAID";
  caregiver: { id: string; name: string };
  shift: { date: string; facility: { name: string } };
  breaks: { id: string; startTime: string; endTime: string | null; autoCapped: boolean }[];
};

const statusOptions = ["SUBMITTED", "APPROVED", "PAID", "ACTIVE"];

export default function TimesheetsPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [status, setStatus] = useState("SUBMITTED");
  const [busy, setBusy] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editClockIn, setEditClockIn] = useState("");
  const [editClockOut, setEditClockOut] = useState("");
  const [editReason, setEditReason] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/timesheets?status=${status}`);
    const json = await res.json();
    setEntries(json.entries ?? []);
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  function toLocalInput(iso: string | null) {
    if (!iso) return "";
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function startEdit(entry: Entry) {
    setEditingId(entry.id);
    setEditClockIn(toLocalInput(entry.clockIn));
    setEditClockOut(toLocalInput(entry.clockOut));
    setEditReason("");
    setError("");
  }

  async function saveEdit(entryId: string) {
    setBusy(entryId);
    setError("");
    try {
      const res = await fetch(`/api/admin/timesheets/${entryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clockIn: editClockIn ? new Date(editClockIn).toISOString() : undefined,
          clockOut: editClockOut ? new Date(editClockOut).toISOString() : undefined,
          reason: editReason,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not save correction");
        return;
      }
      setEditingId(null);
      await load();
    } finally {
      setBusy(null);
    }
  }

  async function approve(entryId: string) {
    setBusy(entryId);
    try {
      await fetch(`/api/admin/timesheets/${entryId}/approve`, { method: "POST" });
      await load();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <PageHeader title="Timesheets" subtitle="Review, correct, and approve before payroll" />

      <div className="mb-4">
        <Select value={status} onChange={(e) => setStatus(e.target.value)} fullWidth={false}>
          {statusOptions.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0) + s.slice(1).toLowerCase()}
            </option>
          ))}
        </Select>
      </div>

      {entries.length === 0 && <p className="text-slate-500 text-sm">No timesheets in this status.</p>}

      <div className="space-y-3">
        {entries.map((entry) => (
          <Card key={entry.id}>
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-slate-900">{entry.caregiver.name}</p>
                <p className="text-sm text-slate-500">
                  {entry.shift.facility.name} · {format(new Date(entry.shift.date), "EEE, MMM d")}
                </p>
              </div>
              <div className="flex gap-1 flex-wrap justify-end">
                {entry.overtimeDailyFlag && <Badge tone="red">Daily OT</Badge>}
                {entry.overtimeWeeklyFlag && <Badge tone="red">Weekly OT</Badge>}
                {entry.breaks.some((b) => b.autoCapped) && <Badge tone="amber">Break capped</Badge>}
              </div>
            </div>

            {editingId === entry.id ? (
              <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                <div>
                  <Label>Clock in</Label>
                  <Input type="datetime-local" value={editClockIn} onChange={(e) => setEditClockIn(e.target.value)} />
                </div>
                <div>
                  <Label>Clock out</Label>
                  <Input type="datetime-local" value={editClockOut} onChange={(e) => setEditClockOut(e.target.value)} />
                </div>
                <div>
                  <Label>Reason for correction (required)</Label>
                  <Input value={editReason} onChange={(e) => setEditReason(e.target.value)} placeholder="e.g. Forgot to clock out" />
                </div>
                <ErrorText>{error}</ErrorText>
                <div className="flex gap-2">
                  <Button disabled={busy === entry.id} onClick={() => saveEdit(entry.id)}>
                    Save Correction
                  </Button>
                  <Button variant="ghost" onClick={() => setEditingId(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="mt-2 text-sm text-slate-600 space-y-0.5">
                  <p>
                    In: {entry.clockIn ? format(new Date(entry.clockIn), "h:mm a") : "—"} · Out:{" "}
                    {entry.clockOut ? format(new Date(entry.clockOut), "h:mm a") : "—"}
                  </p>
                  {entry.breaks.length > 0 && (
                    <p>
                      Breaks:{" "}
                      {entry.breaks
                        .map(
                          (b) =>
                            `${format(new Date(b.startTime), "h:mm a")}–${
                              b.endTime ? format(new Date(b.endTime), "h:mm a") : "open"
                            }`
                        )
                        .join(", ")}
                    </p>
                  )}
                  {entry.roundedMinutes != null && (
                    <p className="font-medium text-slate-800">{(entry.roundedMinutes / 60).toFixed(2)} hrs (rounded)</p>
                  )}
                </div>
                <div className="mt-3 flex gap-2">
                  <Button variant="secondary" fullWidth={false} onClick={() => startEdit(entry)}>
                    Correct Time
                  </Button>
                  {entry.status === "SUBMITTED" && (
                    <Button fullWidth={false} disabled={busy === entry.id} onClick={() => approve(entry.id)}>
                      Approve
                    </Button>
                  )}
                </div>
              </>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
