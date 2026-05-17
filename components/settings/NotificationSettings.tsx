"use client";

import type { MeProjection } from "@/lib/me-serialize";

import { useState } from "react";

export function NotificationSettings({ initial }: { initial: MeProjection }) {
  const [n, setN] = useState(initial.notificationSettings);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function toggle<K extends keyof typeof n>(key: K, value: boolean) {
    const next = { ...n, [key]: value };
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/me/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ notifications: next }),
      });
      const json = (await res.json()) as { ok?: boolean; data?: { user?: MeProjection }; error?: { message?: string } };
      if (!res.ok || !json.ok || !json.data?.user) {
        setMsg(json.error?.message ?? "Switch jammed");
        return;
      }
      setN(json.data.user.notificationSettings);
      setMsg("Notification routing adjusted.");
    } finally {
      setBusy(false);
    }
  }

  const rows = [
    { key: "friendRequests" as const, label: "Friend lattice pings", hint: "When someone requests linkage." },
    { key: "mentions" as const, label: "Mentions scaffold", hint: "Future-ready channel pings." },
    { key: "messages" as const, label: "Message ion stream", hint: "Foundation for routed DM arcs." },
    { key: "adminAlerts" as const, label: "Command relays", hint: "Operator escalations surface here." },
    { key: "sounds" as const, label: "Auditory bloom", hint: "UI chimes respecting device focus." },
  ];

  return (
    <section
      id="notifications"
      className="scroll-mt-28 rounded-[28px] border border-white/10 bg-phantom-graphite/82 p-6 backdrop-blur-2xl sm:p-8"
    >
      <header className="mb-8 border-b border-white/5 pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-phantom-cyan/85">Signal relays</p>
        <h2 className="mt-3 text-xl font-semibold text-white">Notification mesh</h2>
      </header>

      <div className="space-y-4">
        {rows.map((r) => (
          <div key={r.key} className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-white/8 bg-black/25 px-4 py-4">
            <div>
              <p className="text-sm font-medium text-white">{r.label}</p>
              <p className="text-xs text-zinc-500">{r.hint}</p>
            </div>
            <button
              type="button"
              disabled={busy}
              aria-pressed={n[r.key]}
              onClick={() => void toggle(r.key, !n[r.key])}
              className={`relative h-8 w-[52px] rounded-full border border-white/10 transition ${
                n[r.key] ? "bg-phantom-cyan/45 shadow-[0_0_18px_rgba(46,230,255,0.28)]" : "bg-black/55"
              } disabled:opacity-40`}
            >
              <span
                className={`absolute top-1 inline-block h-6 w-6 rounded-full bg-white transition ${n[r.key] ? "left-7" : "left-1"}`}
              />
            </button>
          </div>
        ))}
        {msg ? <p className="text-xs text-phantom-cyan">{msg}</p> : null}
      </div>
    </section>
  );
}
