"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Badge, Card, PageHeader } from "@/components/ui";

type ShiftRow = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  notes: string | null;
  status: "ASSIGNED" | "COMPLETED";
  facility: { name: string };
  timesheet: { roundedMinutes: number | null; status: string } | null;
};

export default function SchedulePage() {
  const [shifts, setShifts] = useState<ShiftRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/caregiver/schedule")
      .then((r) => r.json())
      .then((json) => setShifts(json.shifts ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader title="Your Schedule" subtitle="Upcoming and past assigned shifts" />
      {loading && <p className="text-slate-500 text-sm">Loading...</p>}
      {!loading && shifts.length === 0 && (
        <p className="text-slate-500 text-sm">No shifts scheduled yet.</p>
      )}
      <div className="space-y-3">
        {shifts.map((shift) => (
          <Card key={shift.id}>
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-slate-900">{shift.facility.name}</p>
                <p className="text-sm text-slate-500">
                  {format(new Date(shift.date), "EEE, MMM d")} · {format(new Date(shift.startTime), "h:mm a")}
                  {" – "}
                  {format(new Date(shift.endTime), "h:mm a")}
                </p>
                {shift.notes && <p className="text-sm text-slate-500 mt-1">{shift.notes}</p>}
              </div>
              <Badge tone={shift.status === "COMPLETED" ? "green" : "blue"}>
                {shift.status === "COMPLETED" ? "Completed" : "Scheduled"}
              </Badge>
            </div>
            {shift.timesheet?.roundedMinutes != null && (
              <p className="text-sm text-slate-500 mt-2">
                {(shift.timesheet.roundedMinutes / 60).toFixed(2)} hrs · {shift.timesheet.status}
              </p>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
