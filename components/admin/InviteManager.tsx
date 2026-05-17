"use client";

import { useCallback, useEffect, useState } from "react";

import { CreateInviteModal } from "@/components/admin/CreateInviteModal";
import { InviteCard, type InviteRow } from "@/components/admin/InviteCard";
import { Button } from "@/components/ui/Button";

export function InviteManager() {
  const [rows, setRows] = useState<InviteRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/invites", { credentials: "include" });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: { message?: string };
        data?: InviteRow[];
      };
      if (!res.ok || !json.ok || !json.data) {
        setError(json.error?.message ?? "Could not sync invites");
        return;
      }
      setRows(json.data);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.4em] text-phantom-cyan/85">Phantom keys</p>
          <h2 className="text-2xl font-semibold tracking-tight text-white">Invite lattice</h2>
        </div>
        <div className="flex gap-3">
          <Button type="button" variant="ghost" disabled={busy} onClick={() => void load()}>
            Resync
          </Button>
          <Button type="button" className="shadow-[0_0_24px_rgba(124,109,255,0.35)]" onClick={() => setModalOpen(true)}>
            Mint relic
          </Button>
        </div>
      </div>

      {error ? <p className="rounded-2xl border border-phantom-danger/35 bg-black/35 px-4 py-3 text-xs text-phantom-danger">{error}</p> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {rows.length === 0 && !busy ? (
          <p className="text-sm text-zinc-500">No invites yet · mint the first conduit.</p>
        ) : null}
        {rows.map((r) => (
          <InviteCard key={r.id} row={r} onChanged={() => void load()} />
        ))}
      </div>

      <CreateInviteModal open={modalOpen} onClose={() => setModalOpen(false)} onCreated={() => void load()} />
    </div>
  );
}
