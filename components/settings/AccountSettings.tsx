"use client";

import type { MeProjection } from "@/lib/me-serialize";

import { useState } from "react";

import { normalizeEmail } from "@/lib/auth-ident";

export type SessionChip = {
  id: string;
  createdAt: string;
  userAgent: string | null;
  ipAddr: string | null;
};

export function AccountSettings({ initial, sessions }: { initial: MeProjection; sessions: SessionChip[] }) {
  const [displayName, setDisplayName] = useState(initial.displayName ?? "");
  const [email, setEmail] = useState(initial.email ?? "");
  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function saveDisplayName() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/me/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ displayName: displayName.trim().length ? displayName.trim() : null }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: { message?: string } };
      setMsg(json.ok ? "Display moniker etched." : json.error?.message ?? "Unable to save");
    } finally {
      setBusy(false);
    }
  }

  async function saveEmail() {
    setBusy(true);
    setMsg(null);
    try {
      const trimmed = email.trim();
      let next: string | null = null;
      if (trimmed.length) {
        const normalized = normalizeEmail(trimmed);
        const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!normalized || !EMAIL_RE.test(normalized)) {
          setMsg("Email format rejected by vault grammar.");
          setBusy(false);
          return;
        }
        next = normalized;
      }

      const res = await fetch("/api/me/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ account: { email: next } }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: { message?: string } };
      setMsg(json.ok ? "Courier channel rewired." : json.error?.message ?? "Unable to save");
      if (json.ok && next === null) setEmail("");
    } finally {
      setBusy(false);
    }
  }

  async function savePassword() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/me/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ oldPassword: oldPass, newPassword: newPass }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: { message?: string } };
      if (json.ok) {
        setOldPass("");
        setNewPass("");
        setMsg("Lattice key spun forward.");
      } else {
        setMsg(json.error?.message ?? "Unable to rotate password");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="account"
      className="scroll-mt-28 rounded-[28px] border border-white/10 bg-phantom-graphite/85 p-6 backdrop-blur-2xl sm:p-8"
    >
      <header className="mb-8 border-b border-white/5 pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-phantom-cyan/85">Citadel identity</p>
        <h2 className="mt-3 text-xl font-semibold text-white">Account anchor</h2>
      </header>

      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <label className="block space-y-2">
            <span className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Display moniker (@{initial.username})</span>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value.slice(0, 72))}
              className="w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-2.5 text-sm text-white outline-none transition focus:border-phantom-cyan/35 focus:ring-2 focus:ring-phantom-cyan/35"
              placeholder={`Default · ${initial.username}`}
            />
          </label>
          <label className="block space-y-2">
            <span className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Email uplink</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value.slice(0, 254))}
              className="w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-2.5 text-sm text-white outline-none transition focus:border-phantom-cyan/35 focus:ring-2 focus:ring-phantom-cyan/35"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void saveDisplayName()}
            className="rounded-2xl border border-white/10 bg-white/10 px-5 py-2 text-xs font-semibold uppercase tracking-[0.26em] text-white transition hover:border-phantom-cyan/40 disabled:opacity-40"
          >
            Save moniker
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void saveEmail()}
            className="rounded-2xl border border-white/10 px-5 py-2 text-xs font-semibold uppercase tracking-[0.26em] text-zinc-200 transition hover:border-phantom-cyan/40 disabled:opacity-40"
          >
            Save email
          </button>
        </div>

        <div className="grid gap-6 border-t border-white/5 pt-6 lg:grid-cols-2">
          <label className="block space-y-2">
            <span className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Current passphrase</span>
            <input
              type="password"
              value={oldPass}
              onChange={(e) => setOldPass(e.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-2.5 text-sm text-white outline-none"
              autoComplete="current-password"
            />
          </label>
          <label className="block space-y-2">
            <span className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Replacement key</span>
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-2.5 text-sm text-white outline-none"
              autoComplete="new-password"
            />
          </label>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void savePassword()}
          className="rounded-2xl border border-phantom-danger/35 bg-gradient-to-r from-phantom-violet/20 to-transparent px-5 py-2 text-xs font-semibold uppercase tracking-[0.26em] text-white transition hover:border-phantom-danger/60 disabled:opacity-40"
        >
          Rotate password matrix
        </button>

        <div className="rounded-3xl border border-white/5 bg-black/30 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-zinc-500">Session relays</p>
          <p className="mt-3 text-xs text-zinc-400">
            Tokens are opaque fingerprints. Showing the newest {sessions.length} handshakes bound to your shell.
          </p>
          <div className="mt-5 space-y-3">
            {sessions.length === 0 ? (
              <p className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-zinc-500">
                No secondary uplinks synced into this dossier snapshot.
              </p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  className="rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-xs text-zinc-300 transition hover:border-white/18"
                >
                  <p className="text-zinc-500">{new Date(s.createdAt).toLocaleString()}</p>
                  <p className="mt-2 text-[11px] text-zinc-500">
                    {(s.userAgent ?? "classified client").slice(0, 180)}
                    {s.userAgent && s.userAgent.length > 180 ? "…" : ""}
                  </p>
                  <p className="text-[11px] text-zinc-600">{s.ipAddr ?? "cloaked egress"}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {msg ? <p className="text-xs text-phantom-cyan">{msg}</p> : null}
      </div>
    </section>
  );
}
