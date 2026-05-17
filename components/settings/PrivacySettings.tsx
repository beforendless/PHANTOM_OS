"use client";

import type { MeProjection } from "@/lib/me-serialize";

import { useState } from "react";

export function PrivacySettings({ initial }: { initial: MeProjection }) {
  const [privacy, setPrivacy] = useState(initial.privacySettings);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const avatarNote = { everyone: "Any signed operator", friends_only: "Accepted links only" } as const;
  const avatarVis = privacy.avatarVisibility === "friends_only" ? "friends_only" : "everyone";
  async function commit(next: Partial<typeof privacy>) {
    setBusy(true);
    setMsg(null);
    const merged = { ...privacy, ...next };
    try {
      const res = await fetch("/api/me/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ privacy: merged }),
      });
      const json = (await res.json()) as { ok?: boolean; data?: { user?: MeProjection }; error?: { message?: string } };
      if (!res.ok || !json.ok || !json.data?.user) {
        setMsg(json.error?.message ?? "Policy rejected");
        return;
      }
      setPrivacy(json.data.user.privacySettings);
      setMsg("Privacy lattice rewoven.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="privacy"
      className="scroll-mt-28 rounded-[28px] border border-white/10 bg-phantom-graphite/82 p-6 backdrop-blur-2xl sm:p-8"
    >
      <header className="mb-8 border-b border-white/5 pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-phantom-cyan/85">Shields online</p>
        <h2 className="mt-3 text-xl font-semibold text-white">Privacy grid</h2>
      </header>

      <div className="space-y-5">
        <ToggleRow
          label="Reveal online pulse"
          hint="Feeds friend HUDs + shell chrome when active."
          on={privacy.showOnlineStatus}
          disabled={busy}
          onChange={(v) => void commit({ showOnlineStatus: v })}
        />
        <ToggleRow
          label="Broadcast activity strata"
          hint="Lets peers infer what lattice you occupy."
          on={privacy.showActivityStatus}
          disabled={busy}
          onChange={(v) => void commit({ showActivityStatus: v })}
        />
        <ToggleRow
          label="Direct message ingress"
          hint="Baseline DM routing — granular routing lands later."
          on={privacy.allowDirectMessages}
          disabled={busy}
          onChange={(v) => void commit({ allowDirectMessages: v })}
        />

        <div className="rounded-3xl border border-white/10 bg-black/30 p-4">
          <p className="text-xs font-semibold text-white">Inbound link requests</p>
          <p className="mt-2 text-xs text-zinc-500">Govern who may ping a friend handshake toward you.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <ChoiceChip
              active={privacy.friendRequestsFrom === "everyone"}
              disabled={busy}
              label="All operators"
              onClick={() => void commit({ friendRequestsFrom: "everyone" })}
            />
            <ChoiceChip
              active={privacy.friendRequestsFrom === "nobody"}
              disabled={busy}
              label="Muted inbox"
              onClick={() => void commit({ friendRequestsFrom: "nobody" })}
            />
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-black/30 p-4">
          <p className="text-xs font-semibold text-white">Portrait exposure</p>
          <p className="mt-2 text-xs text-zinc-500">{avatarNote[avatarVis]}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <ChoiceChip
              active={privacy.avatarVisibility === "everyone"}
              disabled={busy}
              label="Open channel"
              onClick={() => void commit({ avatarVisibility: "everyone" })}
            />
            <ChoiceChip
              active={privacy.avatarVisibility === "friends_only"}
              disabled={busy}
              label="Bonded relays"
              onClick={() => void commit({ avatarVisibility: "friends_only" })}
            />
          </div>
        </div>

        {msg ? <p className="text-xs text-phantom-cyan">{msg}</p> : null}
      </div>
    </section>
  );
}

function ToggleRow({
  label,
  hint,
  on,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  on: boolean;
  disabled: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-white/8 bg-black/25 px-4 py-4">
      <div>
        <p className="text-sm font-medium text-white">{label}</p>
        <p className="text-xs text-zinc-500">{hint}</p>
      </div>
      <button
        type="button"
        disabled={disabled}
        aria-pressed={on}
        onClick={() => onChange(!on)}
        className={`relative h-8 w-[52px] rounded-full border border-white/10 transition ${
          on ? "bg-phantom-violet/55 shadow-glow" : "bg-black/55"
        } disabled:opacity-40`}
      >
        <span
          className={`absolute top-1 inline-block h-6 w-6 rounded-full bg-white transition ${
            on ? "left-7" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

function ChoiceChip({
  label,
  active,
  disabled,
  onClick,
}: {
  label: string;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-2xl border px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition ${
        active
          ? "border-white/35 bg-white/10 text-white"
          : "border-white/10 text-zinc-500 hover:border-white/20 hover:text-white"
      } disabled:opacity-40`}
    >
      {label}
    </button>
  );
}
