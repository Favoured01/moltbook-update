"use client";

import { use, useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { Badge, Button, Card, ErrorText, Input, Label, PageHeader } from "@/components/ui";

type Facility = { id: string; name: string };
type PayRate = { id: string; hourlyRate: number; effectiveFrom: string; effectiveTo: string | null };
type CaregiverDetail = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  active: boolean;
  facilities: { facility: Facility }[];
  payRates: PayRate[];
};

export default function CaregiverDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [caregiver, setCaregiver] = useState<CaregiverDetail | null>(null);
  const [allFacilities, setAllFacilities] = useState<Facility[]>([]);
  const [newRate, setNewRate] = useState("");
  const [newPin, setNewPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [cRes, fRes] = await Promise.all([
      fetch(`/api/admin/caregivers/${id}`),
      fetch("/api/admin/facilities"),
    ]);
    const cJson = await cRes.json();
    const fJson = await fRes.json();
    setCaregiver(cJson.caregiver ?? null);
    setAllFacilities(fJson.facilities ?? []);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleActive() {
    if (!caregiver) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/caregivers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !caregiver.active }),
      });
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function toggleFacility(facilityId: string) {
    if (!caregiver) return;
    const current = caregiver.facilities.map((f) => f.facility.id);
    const next = current.includes(facilityId)
      ? current.filter((f) => f !== facilityId)
      : [...current, facilityId];
    setBusy(true);
    try {
      await fetch(`/api/admin/caregivers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ facilityIds: next }),
      });
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function saveRate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/caregivers/${id}/rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hourlyRate: Number(newRate) }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not update rate");
        return;
      }
      setNewRate("");
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function resetPin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/caregivers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPin }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not reset PIN");
        return;
      }
      setNewPin("");
    } finally {
      setBusy(false);
    }
  }

  if (!caregiver) return <p className="text-slate-500">Loading...</p>;

  const currentRate = caregiver.payRates.find((r) => !r.effectiveTo);
  const assignedIds = caregiver.facilities.map((f) => f.facility.id);

  return (
    <div>
      <PageHeader title={caregiver.name} subtitle={caregiver.phone ?? undefined} />

      <Card className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <span className="font-semibold text-slate-800">Status</span>
          <div className="flex items-center gap-3">
            <Badge tone={caregiver.active ? "green" : "slate"}>{caregiver.active ? "Active" : "Inactive"}</Badge>
            <Button variant="secondary" fullWidth={false} disabled={busy} onClick={toggleActive}>
              {caregiver.active ? "Deactivate" : "Reactivate"}
            </Button>
          </div>
        </div>

        <span className="font-semibold text-slate-800 block mb-2">Facilities</span>
        <div className="flex flex-wrap gap-2">
          {allFacilities.map((f) => (
            <button
              key={f.id}
              disabled={busy}
              onClick={() => toggleFacility(f.id)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium border-2 ${
                assignedIds.includes(f.id)
                  ? "bg-teal-700 border-teal-700 text-white"
                  : "border-slate-300 text-slate-600"
              }`}
            >
              {f.name}
            </button>
          ))}
        </div>
      </Card>

      <Card className="mb-4">
        <p className="font-semibold text-slate-800 mb-2">Current rate</p>
        <p className="text-2xl font-bold text-teal-800 mb-3">
          {currentRate ? `$${currentRate.hourlyRate.toFixed(2)} / hr` : "Not set"}
        </p>
        <form onSubmit={saveRate} className="flex gap-2 items-end">
          <div className="flex-1">
            <Label>New rate ($/hr)</Label>
            <Input type="number" step="0.01" min="0" value={newRate} onChange={(e) => setNewRate(e.target.value)} required />
          </div>
          <Button type="submit" fullWidth={false} disabled={busy}>
            Update
          </Button>
        </form>
        <ErrorText>{error}</ErrorText>

        {caregiver.payRates.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-medium text-slate-600 mb-2">Rate history</p>
            <div className="space-y-1">
              {caregiver.payRates.map((r) => (
                <div key={r.id} className="flex justify-between text-sm text-slate-600">
                  <span>
                    {format(new Date(r.effectiveFrom), "MMM d, yyyy")}
                    {r.effectiveTo ? ` – ${format(new Date(r.effectiveTo), "MMM d, yyyy")}` : " – present"}
                  </span>
                  <span className="font-medium">${r.hourlyRate.toFixed(2)}/hr</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card>
        <p className="font-semibold text-slate-800 mb-2">Reset PIN</p>
        <form onSubmit={resetPin} className="flex gap-2 items-end">
          <div className="flex-1">
            <Label>New PIN</Label>
            <Input value={newPin} onChange={(e) => setNewPin(e.target.value)} inputMode="numeric" required />
          </div>
          <Button type="submit" fullWidth={false} disabled={busy}>
            Reset
          </Button>
        </form>
      </Card>
    </div>
  );
}
