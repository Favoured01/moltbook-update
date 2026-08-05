"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, ErrorText, Input, Label, PageHeader } from "@/components/ui";

type Facility = { id: string; name: string; active: boolean };

export default function FacilitiesPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/facilities");
    const json = await res.json();
    setFacilities(json.facilities ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function addFacility(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/facilities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not add facility");
        return;
      }
      setName("");
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="Facilities" subtitle="Locations caregivers can be assigned to" />

      <Card className="mb-4">
        <form onSubmit={addFacility} className="flex gap-2 items-end">
          <div className="flex-1">
            <Label>New facility name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sunrise Manor" required />
          </div>
          <Button type="submit" fullWidth={false} disabled={busy}>
            Add
          </Button>
        </form>
        <ErrorText>{error}</ErrorText>
      </Card>

      <div className="space-y-2">
        {facilities.map((f) => (
          <Card key={f.id} className="flex items-center justify-between !py-3">
            <span className="font-medium text-slate-900">{f.name}</span>
            <Badge tone={f.active ? "green" : "slate"}>{f.active ? "Active" : "Inactive"}</Badge>
          </Card>
        ))}
      </div>
    </div>
  );
}
