"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Badge, Button, Card, ErrorText, Input, Label, PageHeader } from "@/components/ui";

type Facility = { id: string; name: string };
type Caregiver = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  active: boolean;
  currentRate: number | null;
  facilities: { facility: Facility }[];
};

export default function CaregiversPage() {
  const [caregivers, setCaregivers] = useState<Caregiver[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);

  const load = useCallback(async () => {
    const [cRes, fRes] = await Promise.all([
      fetch("/api/admin/caregivers"),
      fetch("/api/admin/facilities"),
    ]);
    const cJson = await cRes.json();
    const fJson = await fRes.json();
    setCaregivers(cJson.caregivers ?? []);
    setFacilities(fJson.facilities ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function toggleFacility(id: string) {
    setSelectedFacilities((prev) => (prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]));
  }

  async function addCaregiver(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/caregivers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          pin,
          facilityIds: selectedFacilities,
          hourlyRate: hourlyRate ? Number(hourlyRate) : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not add caregiver");
        return;
      }
      setName("");
      setPhone("");
      setPin("");
      setHourlyRate("");
      setSelectedFacilities([]);
      setShowForm(false);
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="Caregivers" subtitle="Manage staff, facility assignments, and pay rates" />

      <div className="mb-4">
        <Button fullWidth={false} onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "+ Add Caregiver"}
        </Button>
      </div>

      {showForm && (
        <Card className="mb-4">
          <form onSubmit={addCaregiver} className="space-y-3">
            <div>
              <Label>Full name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <Label>Phone</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <Label>Login PIN (4+ digits)</Label>
              <Input value={pin} onChange={(e) => setPin(e.target.value)} inputMode="numeric" required />
            </div>
            <div>
              <Label>Starting hourly rate ($)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
              />
            </div>
            <div>
              <Label>Facilities</Label>
              <div className="flex flex-wrap gap-2">
                {facilities.map((f) => (
                  <button
                    type="button"
                    key={f.id}
                    onClick={() => toggleFacility(f.id)}
                    className={`rounded-full px-3 py-1.5 text-sm font-medium border-2 ${
                      selectedFacilities.includes(f.id)
                        ? "bg-teal-700 border-teal-700 text-white"
                        : "border-slate-300 text-slate-600"
                    }`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </div>
            <ErrorText>{error}</ErrorText>
            <Button type="submit" disabled={busy}>
              Save Caregiver
            </Button>
          </form>
        </Card>
      )}

      <div className="space-y-2">
        {caregivers.map((c) => (
          <Link key={c.id} href={`/admin/caregivers/${c.id}`}>
            <Card className="!py-3 hover:border-teal-300 transition">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900">{c.name}</p>
                  <p className="text-sm text-slate-500">
                    {c.facilities.map((f) => f.facility.name).join(", ") || "No facilities assigned"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-teal-800">
                    {c.currentRate != null ? `$${c.currentRate.toFixed(2)}/hr` : "No rate set"}
                  </p>
                  <Badge tone={c.active ? "green" : "slate"}>{c.active ? "Active" : "Inactive"}</Badge>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
