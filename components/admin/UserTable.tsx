"use client";

import type { UserRole } from "@prisma/client";
import { useCallback, useEffect, useState } from "react";

import { UserRow, type AdminUserRow } from "./UserRow";

export function UserTable({ actorRole, version }: { actorRole: UserRole; version: number }) {
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/admin/users?${params}`, { credentials: "include" });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: { users?: AdminUserRow[] };
        error?: { message?: string };
      };
      if (!res.ok || !json.ok || !json.data?.users) {
        setError(json.error?.message ?? "Load failed");
        return;
      }
      setRows(json.data.users);
    } finally {
      setBusy(false);
    }
  }, [q]);

  useEffect(() => {
    void load();
  }, [load, version]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[200px] flex-1">
          <label className="mb-1.5 block text-xs font-medium text-zinc-400">Query</label>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Username / display name…"
            className="w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-phantom-violet/50"
          />
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-xl border border-white/10 px-4 py-2 text-[11px] uppercase tracking-widest text-zinc-300 hover:border-phantom-cyan/35"
        >
          Search
        </button>
      </div>

      {error ? (
        <p className="rounded-2xl border border-phantom-danger/35 bg-black/35 px-4 py-2 text-xs text-phantom-danger">
          {error}
        </p>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-black/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-xl">
        <table className="min-w-full border-collapse">
          <thead>
            <tr className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              <th className="py-3 pr-4 font-medium">Operator</th>
              <th className="py-3 pr-4 font-medium">Role</th>
              <th className="py-3 pr-4 font-medium">Status</th>
              <th className="py-3 pr-4 font-medium">Sessions</th>
              <th className="py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {busy && rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-sm text-zinc-500">
                  Syncing directory…
                </td>
              </tr>
            ) : null}
            {!busy && rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-sm text-zinc-500">
                  No operators match this query.
                </td>
              </tr>
            ) : null}
            {rows.map((u) => (
              <UserRow key={u.id} user={u} actorRole={actorRole} onUpdated={() => void load()} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
