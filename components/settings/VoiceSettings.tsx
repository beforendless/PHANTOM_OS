"use client";

import type { MeProjection } from "@/lib/me-serialize";

import { useMemo, useState } from "react";

export function VoiceSettings({ initial }: { initial: MeProjection }) {
  const [audio, setAudio] = useState(initial.audioSettings);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const options = useMemo(
    () => [
      { value: "", label: "System phantom bus" },
      { value: "phantom-slot-alpha", label: "Prototype MIC · alpha" },
    ],
    [],
  );

  async function commit(next: typeof audio) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/me/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ audio: next }),
      });

      const json = (await res.json()) as { ok?: boolean; data?: { user?: MeProjection }; error?: { message?: string } };
      if (!res.ok || !json.ok || !json.data?.user) {
        setMsg(json.error?.message ?? "Audio matrix rejected");
        return;
      }

      setAudio(json.data.user.audioSettings);
      setMsg("Voice routing staged for realtime binding.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="voice" className="scroll-mt-28 rounded-[28px] border border-white/10 bg-phantom-graphite/82 p-6 backdrop-blur-2xl sm:p-8">
      <header className="mb-8 border-b border-white/5 pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-phantom-cyan/85">Acoustic relays</p>
        <h2 className="mt-3 text-xl font-semibold text-white">Voice conduit scaffold</h2>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <label className="space-y-2">
          <span className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Ingress device</span>
          <select
            disabled={busy}
            value={audio.inputDeviceId ?? ""}
            onChange={(e) =>
              void commit({
                ...audio,
                inputDeviceId: e.target.value.trim().length ? e.target.value : null,
              })
            }
            className="mt-2 w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white outline-none"
          >
            {options.map((o) => (
              <option key={o.value || "default"} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Ingress sensitivity</span>
            <span className="text-xs text-white">{audio.inputSensitivity}%</span>
          </div>
          <input
            type="range"
            disabled={busy}
            min={0}
            max={100}
            value={audio.inputSensitivity}
            onChange={(e) =>
              void commit({
                ...audio,
                inputSensitivity: Number(e.target.value),
              })
            }
            className="mt-3 w-full accent-phantom-violet"
          />
        </div>

        <ToggleLine
          label="Default mute gate"
          on={audio.defaultMuted}
          disabled={busy}
          flip={() => void commit({ ...audio, defaultMuted: !audio.defaultMuted })}
        />

        <ToggleLine
          label="Default deafen lattice"
          on={audio.defaultDeafened}
          disabled={busy}
          flip={() => void commit({ ...audio, defaultDeafened: !audio.defaultDeafened })}
        />

        <ToggleLine
          label="Noise suppression weave"
          on={audio.noiseSuppression}
          disabled={busy}
          flip={() => void commit({ ...audio, noiseSuppression: !audio.noiseSuppression })}
        />
      </div>

      <p className="mt-6 text-xs leading-relaxed text-zinc-500">
        Values persist to your operator record; WebRTC bridging reads them once the kinetic voice loop lands.
      </p>

      {msg ? <p className="mt-4 text-xs text-phantom-cyan">{msg}</p> : null}
    </section>
  );
}

function ToggleLine({
  label,
  on,
  disabled,
  flip,
}: {
  label: string;
  on: boolean;
  disabled?: boolean;
  flip: () => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-[22px] border border-white/10 bg-black/25 px-4 py-3">
      <p className="text-sm text-white">{label}</p>
      <button
        type="button"
        disabled={disabled}
        aria-pressed={on}
        onClick={flip}
        className={`relative h-8 w-[52px] rounded-full border border-white/10 transition ${
          on ? "bg-phantom-signal/45" : "bg-black/55"
        } disabled:opacity-40`}
      >
        <span className={`absolute top-1 inline-block h-6 w-6 rounded-full bg-white transition ${on ? "left-7" : "left-1"}`} />
      </button>
    </div>
  );
}
