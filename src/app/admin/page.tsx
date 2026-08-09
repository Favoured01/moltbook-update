"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";

type Stats = {
  openShifts: number;
  submittedTimesheets: number;
  activeCaregivers: number;
  overtimeFlags: number;
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then((r) => r.json())
      .then(setStats);
  }, []);

  const tiles = [
    { label: "Open shifts", value: stats?.openShifts, href: "/admin/shifts", tone: "text-blue-700" },
    { label: "Timesheets to review", value: stats?.submittedTimesheets, href: "/admin/timesheets", tone: "text-amber-700" },
    { label: "Active caregivers", value: stats?.activeCaregivers, href: "/admin/caregivers", tone: "text-teal-700" },
    { label: "Overtime flags", value: stats?.overtimeFlags, href: "/admin/timesheets", tone: "text-red-700" },
  ];

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Overview of Reliable Agency operations" />
      <div className="grid grid-cols-2 gap-3">
        {tiles.map((tile) => (
          <Link key={tile.label} href={tile.href}>
            <Card className="hover:border-teal-300 transition">
              <p className="text-sm text-slate-500">{tile.label}</p>
              <p className={`text-3xl font-bold mt-1 ${tile.tone}`}>{tile.value ?? "–"}</p>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Link href="/admin/shifts">
          <Card className="hover:border-teal-300 transition">
            <p className="font-semibold text-slate-900">Post an open shift</p>
            <p className="text-sm text-slate-500 mt-1">Let caregivers claim it first-come, first-served</p>
          </Card>
        </Link>
        <Link href="/admin/timesheets">
          <Card className="hover:border-teal-300 transition">
            <p className="font-semibold text-slate-900">Review timesheets</p>
            <p className="text-sm text-slate-500 mt-1">Approve submitted hours before payroll</p>
          </Card>
        </Link>
        <Link href="/admin/payroll">
          <Card className="hover:border-teal-300 transition">
            <p className="font-semibold text-slate-900">Run payroll</p>
            <p className="text-sm text-slate-500 mt-1">Generate a Zelle-ready summary</p>
          </Card>
        </Link>
      </div>
    </div>
  );
}
