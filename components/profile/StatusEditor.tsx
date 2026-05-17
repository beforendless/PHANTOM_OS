"use client";

import { useState } from "react";

import type { MeProjection } from "@/lib/me-serialize";

const PRESETS = [
  { label: "Online", value: "ONLINE" },
  { label: "Idle", value: "IDLE" },
  { label: "Do not disturb", value: "DND" },
  { label: "Invisible", value: "INVISIBLE" },
] as const;

export function StatusEditor({
  user,
  onSaved,
}: {
  user: MeProjection;
  onSaved?: (next: MeProjection) => void;
}) {
  const [state, setState] = useState(user.presenceStatus);
  const [custom, setCustom] = useState(user.customStatus ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setErr(null);
    try {
      const payload = JSON.stringify({
        status: state,
        customStatus: custom.trim().length ? custom.trim().slice(0, 100) : null,
      });
      const res = await fetch("/api/me/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: payload,
      });

      const json = (await res.json()) as { ok?: boolean; data?: { user?: MeProjection }; error?: { message?: string } };
      if (!res.ok || !json.ok || !json.data?.user) {
        setErr(json.error?.message ?? "Could not crystallize signals");
        return;
      }

      const next = json.data.user;
      setState(next.presenceStatus);
      setCustom(next.customStatus ?? "");
      onSaved?.(next);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 rounded-3xl border border-white/8 bg-black/25 p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-zinc-500">Presence sheath</p>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.value}
            type="button"
            onClick={() => setState(p.value)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
              state === p.value
                ? "bg-phantom-violet/30 text-white shadow-glow"
                : "border border-white/10 text-zinc-400 hover:border-white/20 hover:text-white"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div>
        <label className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Custom filament</label>
        <input
          value={custom}
          maxLength={100}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Architecting relays…"
          className="mt-2 w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-2.5 text-sm text-white outline-none transition focus:border-phantom-violet-soft/55 focus:ring-2 focus:ring-phantom-violet/35"
        />
      </div>
      <div className="flex items-center gap-4">
        <button
          type="button"
          disabled={busy}
          onClick={() => void save()}
          className="rounded-2xl border border-white/10 bg-white/10 px-5 py-2 text-xs font-semibold uppercase tracking-[0.26em] text-white transition hover:border-phantom-cyan/35 disabled:opacity-40"
        >
          {busy ? "Publishing…" : "Commit sheath"}
        </button>
        {err ? <p className="text-xs text-phantom-danger">{err}</p> : null}
      </div>
    </div>
  );
}
