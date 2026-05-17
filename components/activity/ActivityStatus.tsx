"use client";

import { useEffect, useState } from "react";

export function ActivityStatus({ compact }: { compact?: boolean }) {
  const [line, setLine] = useState("Syncing workstation…");

  useEffect(() => {
    let alive = true;
    const pulse = async () => {
      const res = await fetch("/api/activity");
      const raw = await res.json().catch(() => null as unknown);
      const body =
        typeof raw === "object" && raw !== null ? (raw as { ok?: boolean; data?: { activity?: { type?: string; status?: string } } }) : null;
      const act = body?.data?.activity;
      if (!alive) return;
      if (act?.type) {
        setLine(`${act.type.replace(/_/g, " ").toUpperCase()} · ${(act.status ?? "ACTIVE").toLowerCase()}`);
      } else {
        setLine("Signal dormant");
      }
    };
    void pulse();
    const t = window.setInterval(pulse, 28_000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, []);

  return (
    <div
      className={`rounded-2xl border border-white/[0.05] bg-gradient-to-r from-black/66 via-black/36 to-transparent ${
        compact ? "px-3 py-1.5" : "px-4 py-2"
      }`}
    >
      <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-phantom-cyan/95">Presence feed</p>
      <p className="mt-1 max-w-[220px] truncate text-[11px] text-white/90">{line}</p>
    </div>
  );
}
