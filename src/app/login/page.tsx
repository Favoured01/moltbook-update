"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Card, ErrorText, Input, Label, Select } from "@/components/ui";

type Mode = "caregiver" | "admin";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>("caregiver");

  const [caregivers, setCaregivers] = useState<{ id: string; name: string }[]>([]);
  const [caregiverId, setCaregiverId] = useState("");
  const [pin, setPin] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/caregivers-list")
      .then((r) => r.json())
      .then((data) => {
        setCaregivers(data.caregivers ?? []);
        if (data.caregivers?.length) setCaregiverId(data.caregivers[0].id);
      })
      .catch(() => setCaregivers([]));
  }, []);

  async function submitCaregiver(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/caregiver-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caregiverId, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Login failed");
        return;
      }
      router.push(searchParams.get("next") || "/caregiver");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function submitAdmin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Login failed");
        return;
      }
      router.push(searchParams.get("next") || "/admin");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center px-4 py-10 bg-slate-50">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-teal-800">Reliable Agency</h1>
          <p className="text-slate-500 text-sm mt-1">Timesheets &amp; Scheduling</p>
        </div>

        <div className="flex mb-4 rounded-xl bg-slate-200 p-1">
          <button
            className={`flex-1 tap-target rounded-lg text-sm font-semibold ${mode === "caregiver" ? "bg-white text-teal-800 shadow" : "text-slate-600"}`}
            onClick={() => setMode("caregiver")}
            type="button"
          >
            Caregiver
          </button>
          <button
            className={`flex-1 tap-target rounded-lg text-sm font-semibold ${mode === "admin" ? "bg-white text-teal-800 shadow" : "text-slate-600"}`}
            onClick={() => setMode("admin")}
            type="button"
          >
            Admin
          </button>
        </div>

        <Card>
          {mode === "caregiver" ? (
            <form onSubmit={submitCaregiver} className="space-y-4">
              <div>
                <Label>Your name</Label>
                <Select value={caregiverId} onChange={(e) => setCaregiverId(e.target.value)} required>
                  {caregivers.length === 0 && <option value="">No caregivers yet</option>}
                  {caregivers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>PIN</Label>
                <Input
                  type="password"
                  inputMode="numeric"
                  placeholder="****"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  required
                />
              </div>
              <ErrorText>{error}</ErrorText>
              <Button type="submit" disabled={loading || !caregiverId}>
                {loading ? "Signing in..." : "Clock In / Sign In"}
              </Button>
            </form>
          ) : (
            <form onSubmit={submitAdmin} className="space-y-4">
              <div>
                <Label>Email</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div>
                <Label>Password</Label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <ErrorText>{error}</ErrorText>
              <Button type="submit" disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
