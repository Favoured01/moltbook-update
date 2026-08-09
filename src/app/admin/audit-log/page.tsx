"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Card, PageHeader } from "@/components/ui";

type LogEntry = {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
  reason: string | null;
  performedAt: string;
  performedBy: { name: string } | null;
};

export default function AuditLogPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/audit-log")
      .then((r) => r.json())
      .then((json) => setLogs(json.logs ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader title="Audit Log" subtitle="Every manual correction and payroll action, who and when" />
      {loading && <p className="text-slate-500 text-sm">Loading...</p>}
      <div className="space-y-2">
        {logs.map((log) => (
          <Card key={log.id} className="!py-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-900">
                {log.action.replace(/_/g, " ")} · {log.entityType}
              </span>
              <span className="text-slate-400">{format(new Date(log.performedAt), "MMM d, h:mm a")}</span>
            </div>
            {log.field && (
              <p className="text-sm text-slate-600 mt-1">
                {log.field}: {log.oldValue ?? "—"} → {log.newValue ?? "—"}
              </p>
            )}
            {log.reason && <p className="text-sm text-slate-500 mt-1">Reason: {log.reason}</p>}
            <p className="text-xs text-slate-400 mt-1">By {log.performedBy?.name ?? "system"}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
