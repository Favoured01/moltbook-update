"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, PageHeader } from "@/components/ui";
import { format } from "date-fns";

type Shift = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  notes: string | null;
  facility: { name: string };
};

type MealBreak = {
  id: string;
  startTime: string;
  endTime: string | null;
};

type ActiveEntry = {
  id: string;
  clockIn: string;
  shift: Shift;
  breaks: MealBreak[];
};

type Dashboard = {
  caregiver: { id: string; name: string };
  activeEntry: ActiveEntry | null;
  upcomingShifts: Shift[];
  hourlyRate: number | null;
};

export default function CaregiverHome() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/caregiver/dashboard");
    const json = await res.json();
    setData(json);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleClockIn(shiftId: string) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/caregiver/clock-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shiftId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error);
        return;
      }
      setConfirmation(`Clocked in at ${format(new Date(json.entry.clockIn), "h:mm a")}`);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function handleClockOut(timesheetEntryId: string) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/caregiver/clock-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timesheetEntryId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error);
        return;
      }
      setConfirmation(`Clocked out at ${format(new Date(json.entry.clockOut), "h:mm a")}`);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function handleBreakStart(timesheetEntryId: string) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/caregiver/break-start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timesheetEntryId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error);
        return;
      }
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function handleBreakEnd(timesheetEntryId: string) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/caregiver/break-end", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timesheetEntryId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error);
        return;
      }
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (loading || !data) {
    return <p className="text-slate-500 text-center py-10">Loading...</p>;
  }

  const { activeEntry, upcomingShifts, caregiver } = data;
  const openBreak = activeEntry?.breaks.find((b) => !b.endTime);

  return (
    <div>
      <PageHeader title={`Hi, ${caregiver.name.split(" ")[0]}`} subtitle="Tap to clock in or out" />

      {confirmation && (
        <div className="mb-4 rounded-xl bg-emerald-100 text-emerald-800 px-4 py-3 text-sm font-medium">
          ✓ {confirmation}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl bg-red-100 text-red-800 px-4 py-3 text-sm font-medium">
          {error}
        </div>
      )}

      {activeEntry ? (
        <Card className="mb-4 border-teal-200">
          <div className="flex items-center justify-between mb-3">
            <Badge tone="green">Active shift</Badge>
            <span className="text-sm text-slate-500">{activeEntry.shift.facility.name}</span>
          </div>
          <p className="text-sm text-slate-600 mb-1">
            Clocked in at{" "}
            <span className="font-semibold text-slate-900">
              {format(new Date(activeEntry.clockIn), "h:mm a")}
            </span>
          </p>
          {activeEntry.shift.notes && (
            <p className="text-sm text-slate-500 mb-3">{activeEntry.shift.notes}</p>
          )}

          <div className="mt-4 space-y-3">
            {openBreak ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3">
                <p className="text-sm text-amber-800 mb-2">
                  On break since {format(new Date(openBreak.startTime), "h:mm a")}
                </p>
                <Button variant="secondary" disabled={busy} onClick={() => handleBreakEnd(activeEntry.id)}>
                  End Break
                </Button>
              </div>
            ) : (
              <Button variant="secondary" disabled={busy} onClick={() => handleBreakStart(activeEntry.id)}>
                Start Break
              </Button>
            )}

            <Button variant="danger" disabled={busy || !!openBreak} onClick={() => handleClockOut(activeEntry.id)}>
              Clock Out
            </Button>
            {openBreak && (
              <p className="text-xs text-center text-slate-500">End your break before clocking out</p>
            )}
          </div>
        </Card>
      ) : (
        <Card className="mb-4">
          <p className="text-slate-500 text-sm">You are not clocked in.</p>
        </Card>
      )}

      <h2 className="font-semibold text-slate-800 mb-2 mt-6">Your upcoming shifts</h2>
      {upcomingShifts.length === 0 && (
        <p className="text-sm text-slate-500">No upcoming shifts assigned yet.</p>
      )}
      <div className="space-y-3">
        {upcomingShifts.map((shift) => (
          <Card key={shift.id}>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-slate-900">{shift.facility.name}</p>
                <p className="text-sm text-slate-500">
                  {format(new Date(shift.date), "EEE, MMM d")} · {format(new Date(shift.startTime), "h:mm a")}
                  {" – "}
                  {format(new Date(shift.endTime), "h:mm a")}
                </p>
              </div>
              {!activeEntry && (
                <Button fullWidth={false} disabled={busy} onClick={() => handleClockIn(shift.id)}>
                  Clock In
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
