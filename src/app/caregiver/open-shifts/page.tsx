"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { Button, Card, PageHeader } from "@/components/ui";

type OpenShift = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  notes: string | null;
  facility: { name: string };
};

export default function OpenShiftsPage() {
  const [shifts, setShifts] = useState<OpenShift[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/caregiver/open-shifts");
    const json = await res.json();
    setShifts(json.shifts ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function claim(id: string) {
    setBusyId(id);
    setMessage("");
    try {
      const res = await fetch(`/api/caregiver/open-shifts/${id}/claim`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setMessage(json.error ?? "Could not claim this shift");
        await load();
        return;
      }
      setMessage("Shift claimed! Check your Schedule tab.");
      await load();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <PageHeader title="Open Shifts" subtitle="First come, first served — tap to claim" />
      {message && (
        <div className="mb-4 rounded-xl bg-teal-50 text-teal-800 px-4 py-3 text-sm font-medium">
          {message}
        </div>
      )}
      {loading && <p className="text-slate-500 text-sm">Loading...</p>}
      {!loading && shifts.length === 0 && (
        <p className="text-slate-500 text-sm">No open shifts right now. Check back later.</p>
      )}
      <div className="space-y-3">
        {shifts.map((shift) => (
          <Card key={shift.id}>
            <p className="font-semibold text-slate-900">{shift.facility.name}</p>
            <p className="text-sm text-slate-500 mb-3">
              {format(new Date(shift.date), "EEE, MMM d")} · {format(new Date(shift.startTime), "h:mm a")}
              {" – "}
              {format(new Date(shift.endTime), "h:mm a")}
            </p>
            {shift.notes && <p className="text-sm text-slate-500 mb-3">{shift.notes}</p>}
            <Button disabled={busyId === shift.id} onClick={() => claim(shift.id)}>
              {busyId === shift.id ? "Claiming..." : "Claim Shift"}
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
