"use client";

import { useCallback, useEffect, useState } from "react";

type Entry = {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata: unknown;
  createdAt: string;
  actor: { id: string; username: string; displayName: string; role: string };
};

export function AuditLogTable({ version }: { version: number }) {
  const [rows, setRows] = useState<Entry[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/audit", { credentials: "include" });
    const json = (await res.json()) as { ok?: boolean; data?: { entries?: Entry[] } };
    if (json.ok && json.data?.entries) setRows(json.data.entries);
  }, []);

  useEffect(() => {
    void load();
  }, [load, version]);

  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10 bg-black/25 backdrop-blur-xl">
      <table className="min-w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.2em] text-zinc-500">
            <th className="py-3 pl-4 font-medium">When</th>
            <th className="py-3 font-medium">Actor</th>
            <th className="py-3 font-medium">Action</th>
            <th className="py-3 font-medium">Target</th>
            <th className="py-3 pr-4 font-medium">Meta</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id} className="border-b border-white/5 text-zinc-300">
              <td className="py-2 pl-4 align-top text-[11px] text-zinc-500">
                {new Date(e.createdAt).toLocaleString()}
              </td>
              <td className="py-2 align-top text-xs">
                @{e.actor.username}
                <span className="block text-[10px] text-zinc-600">{e.actor.role.toLowerCase()}</span>
              </td>
              <td className="py-2 align-top text-xs text-phantom-cyan/90">{e.action}</td>
              <td className="py-2 align-top text-xs">
                {e.targetType}:{e.targetId.slice(0, 8)}…
              </td>
              <td className="max-w-[200px] py-2 pr-4 align-top font-mono text-[10px] text-zinc-500">
                {e.metadata ? JSON.stringify(e.metadata).slice(0, 120) : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
