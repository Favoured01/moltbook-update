"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { Badge, Button, Card, ErrorText, Input, Label, PageHeader, Select } from "@/components/ui";

type Facility = { id: string; name: string };
type Caregiver = { id: string; name: string };
type Shift = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  notes: string | null;
  status: "OPEN" | "ASSIGNED" | "COMPLETED" | "CANCELED";
  facility: Facility;
  caregiver: Caregiver | null;
};

const statusTone: Record<Shift["status"], "blue" | "amber" | "green" | "red"> = {
  OPEN: "amber",
  ASSIGNED: "blue",
  COMPLETED: "green",
  CANCELED: "red",
};

export default function ShiftsPage() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [caregivers, setCaregivers] = useState<Caregiver[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [facilityFilter, setFacilityFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [facilityId, setFacilityId] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [notes, setNotes] = useState("");
  const [caregiverId, setCaregiverId] = useState("");

  const load = useCallback(async () => {
    const qs = new URLSearchParams();
    if (statusFilter) qs.set("status", statusFilter);
    if (facilityFilter) qs.set("facilityId", facilityFilter);
    const [sRes, fRes, cRes] = await Promise.all([
      fetch(`/api/admin/shifts?${qs.toString()}`),
      fetch("/api/admin/facilities"),
      fetch("/api/admin/caregivers"),
    ]);
    const sJson = await sRes.json();
    const fJson = await fRes.json();
    const cJson = await cRes.json();
    setShifts(sJson.shifts ?? []);
    setFacilities(fJson.facilities ?? []);
    setCaregivers(cJson.caregivers ?? []);
  }, [statusFilter, facilityFilter]);

  useEffect(() => {
    load();
  }, [load]);

  async function createShift(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/shifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          facilityId,
          date,
          startTime,
          endTime,
          notes,
          caregiverId: caregiverId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not create shift");
        return;
      }
      setDate("");
      setStartTime("");
      setEndTime("");
      setNotes("");
      setCaregiverId("");
      setShowForm(false);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function assign(shiftId: string, newCaregiverId: string) {
    setBusy(true);
    try {
      await fetch(`/api/admin/shifts/${shiftId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caregiverId: newCaregiverId || null }),
      });
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function cancelShift(shiftId: string) {
    setBusy(true);
    try {
      await fetch(`/api/admin/shifts/${shiftId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELED" }),
      });
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="Shifts" subtitle="Post open shifts or assign caregivers directly" />

      <div className="mb-4 flex flex-wrap gap-2 items-center">
        <Select value={facilityFilter} onChange={(e) => setFacilityFilter(e.target.value)} fullWidth={false}>
          <option value="">All facilities</option>
          {facilities.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} fullWidth={false}>
          <option value="">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELED">Canceled</option>
        </Select>
        <Button fullWidth={false} className="ml-auto" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "+ New Shift"}
        </Button>
      </div>

      {showForm && (
        <Card className="mb-4">
          <form onSubmit={createShift} className="space-y-3">
            <div>
              <Label>Facility</Label>
              <Select value={facilityId} onChange={(e) => setFacilityId(e.target.value)} required>
                <option value="">Select facility</option>
                {facilities.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start time</Label>
                <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
              </div>
              <div>
                <Label>End time</Label>
                <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
              </div>
            </div>
            <div>
              <Label>Notes / role</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Overnight CNA coverage" />
            </div>
            <div>
              <Label>Assign directly (optional — leave blank to post as open)</Label>
              <Select value={caregiverId} onChange={(e) => setCaregiverId(e.target.value)}>
                <option value="">Post as open shift</option>
                {caregivers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <ErrorText>{error}</ErrorText>
            <Button type="submit" disabled={busy}>
              Create Shift
            </Button>
          </form>
        </Card>
      )}

      <div className="space-y-2">
        {shifts.map((shift) => (
          <Card key={shift.id} className="!py-3">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-slate-900">{shift.facility.name}</p>
                <p className="text-sm text-slate-500">
                  {format(new Date(shift.date), "EEE, MMM d")} · {format(new Date(shift.startTime), "h:mm a")}
                  {" – "}
                  {format(new Date(shift.endTime), "h:mm a")}
                </p>
                {shift.notes && <p className="text-sm text-slate-500">{shift.notes}</p>}
              </div>
              <Badge tone={statusTone[shift.status]}>{shift.status}</Badge>
            </div>

            {shift.status !== "COMPLETED" && shift.status !== "CANCELED" && (
              <div className="mt-3 flex gap-2 items-center">
                <div className="flex-1 min-w-0">
                  <Select
                    value={shift.caregiver?.id ?? ""}
                    disabled={busy}
                    onChange={(e) => assign(shift.id, e.target.value)}
                  >
                    <option value="">Unassigned (open)</option>
                    {caregivers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <Button variant="ghost" fullWidth={false} disabled={busy} onClick={() => cancelShift(shift.id)}>
                  Cancel
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
