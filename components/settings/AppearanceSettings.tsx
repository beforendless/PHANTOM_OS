"use client";

import type { MeProjection } from "@/lib/me-serialize";

import { useEffect, useState } from "react";

const accents = ["violet", "cyan", "signal"] as const;

export function AppearanceSettings({ initial }: { initial: MeProjection }) {
  const [accent, setAccent] = useState(initial.accentColor);
  const [reducedMotion, setReducedMotion] = useState(initial.reducedMotion);
  const [compactUi, setCompactUi] = useState(initial.compactUi);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-accent", initial.accentColor);
    document.documentElement.classList.toggle("phantom-motion-soft", initial.reducedMotion);
    document.documentElement.setAttribute("data-density", initial.compactUi ? "compact" : "cozy");
  }, [initial.accentColor, initial.reducedMotion, initial.compactUi]);

  async function save(patch: Partial<{ accentColor: string; reducedMotion: boolean; compactUi: boolean }>) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/me/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          appearance: {
            appearanceTheme: "dark",
            accentColor: patch.accentColor ?? accent,
            reducedMotion: patch.reducedMotion ?? reducedMotion,
            compactUi: patch.compactUi ?? compactUi,
          },
        }),
      });

      const json = (await res.json()) as { ok?: boolean; data?: { user?: MeProjection }; error?: { message?: string } };
      if (!res.ok || !json.ok || !json.data?.user) {
        setMsg(json.error?.message ?? "Unable to repaint shell");
        return;
      }

      const u = json.data.user;
      setAccent(u.accentColor);
      setReducedMotion(u.reducedMotion);
      setCompactUi(u.compactUi);

      document.documentElement.setAttribute("data-accent", u.accentColor);
      document.documentElement.setAttribute("data-density", u.compactUi ? "compact" : "cozy");
      document.documentElement.classList.toggle("phantom-motion-soft", u.reducedMotion);

      setMsg("Visual lattice calibrated — refresh-heavy surfaces inherit on next navigation.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="appearance"
      className="scroll-mt-28 rounded-[28px] border border-white/10 bg-phantom-graphite/82 p-6 backdrop-blur-2xl sm:p-8"
    >
      <header className="mb-8 border-b border-white/5 pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-phantom-cyan/85">Visual sheath</p>
        <h2 className="mt-3 text-xl font-semibold text-white">Appearance lattice</h2>
      </header>

      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold text-white">Chromatic filament</p>
          <p className="text-xs text-zinc-500">Night vector locked — accent defines glow physics.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {accents.map((a) => (
              <button
                key={a}
                type="button"
                disabled={busy}
                onClick={() => void save({ accentColor: a })}
                className={`rounded-2xl border px-5 py-2 text-xs uppercase tracking-[0.22em] transition ${
                  accent === a
                    ? "border-white/35 bg-white/10 text-white"
                    : "border-white/10 text-zinc-500 hover:border-white/20 hover:text-white"
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-white/8 bg-black/25 px-4 py-4">
          <div>
            <p className="text-sm font-medium text-white">Reduced kinematics</p>
            <p className="text-xs text-zinc-500">Tames kinetic flourishes across the graphite shell.</p>
          </div>
          <button
            type="button"
            disabled={busy}
            aria-pressed={reducedMotion}
            onClick={() => void save({ reducedMotion: !reducedMotion })}
            className={`relative h-8 w-[52px] rounded-full border border-white/10 transition ${
              reducedMotion ? "bg-phantom-violet/55 shadow-glow" : "bg-black/55"
            } disabled:opacity-40`}
          >
            <span
              className={`absolute top-1 inline-block h-6 w-6 rounded-full bg-white transition ${reducedMotion ? "left-7" : "left-1"}`}
            />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-white/8 bg-black/25 px-4 py-4">
          <div>
            <p className="text-sm font-medium text-white">Compact lattice</p>
            <p className="text-xs text-zinc-500">Shrinks gutters for dense HUD usage.</p>
          </div>
          <button
            type="button"
            disabled={busy}
            aria-pressed={compactUi}
            onClick={() => void save({ compactUi: !compactUi })}
            className={`relative h-8 w-[52px] rounded-full border border-white/10 transition ${
              compactUi ? "bg-phantom-cyan/35 shadow-glow-cyan" : "bg-black/55"
            } disabled:opacity-40`}
          >
            <span
              className={`absolute top-1 inline-block h-6 w-6 rounded-full bg-white transition ${compactUi ? "left-7" : "left-1"}`}
            />
          </button>
        </div>

        {msg ? <p className="text-xs text-phantom-cyan">{msg}</p> : null}
      </div>
    </section>
  );
}
