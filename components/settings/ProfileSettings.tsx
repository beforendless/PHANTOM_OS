"use client";

import { useState } from "react";

import type { MeProjection } from "@/lib/me-serialize";

import { AvatarUploader } from "@/components/profile/AvatarUploader";
import { StatusEditor } from "@/components/profile/StatusEditor";

function Section({
  id,
  title,
  kicker,
  children,
}: {
  id: string;
  title: string;
  kicker: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-28 rounded-[28px] border border-white/10 bg-phantom-graphite/80 p-6 shadow-inner backdrop-blur-2xl transition hover:border-white/15 hover:shadow-[0_0_40px_rgba(107,92,255,0.08)] sm:p-8"
    >
      <header className="mb-8 border-b border-white/5 pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-phantom-cyan/85">{kicker}</p>
        <h2 className="mt-3 text-xl font-semibold text-white">{title}</h2>
      </header>
      {children}
    </section>
  );
}

export function ProfileSettings({ initial }: { initial: MeProjection }) {
  const [user, setUser] = useState(initial);

  return (
    <Section id="profile" kicker="Persona forge" title="Profile aura">
      <div className="flex flex-col gap-8 lg:flex-row">
        <AvatarUploader avatarUrl={user.avatarUrl} username={user.username} onUploaded={(u) => setUser(u)} />
        <div className="flex flex-1 flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Username</label>
              <input
                readOnly
                value={user.username}
                className="mt-2 w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-2.5 text-sm text-zinc-300 outline-none ring-0"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Role</label>
              <input
                readOnly
                value={user.role.toLowerCase()}
                className="mt-2 w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-2.5 text-sm text-zinc-300 outline-none"
              />
            </div>
          </div>
          <BioField bio={user.bio ?? ""} onSaved={(bio) => setUser((prev) => ({ ...prev, bio }))} />
          <StatusEditor user={user} onSaved={(u) => setUser(u)} />
        </div>
      </div>
    </Section>
  );
}

function BioField({ bio, onSaved }: { bio: string; onSaved: (next: string | null) => void }) {
  const [text, setText] = useState(bio ?? "");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/me/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bio: text }),
      });
      const json = (await res.json()) as { ok?: boolean; data?: { user?: MeProjection }; error?: { message?: string } };
      if (!res.ok || !json.ok || !json.data?.user) {
        setErr(json.error?.message ?? "Could not save");
        return;
      }
      const nextBio = json.data.user.bio;
      setText(nextBio ?? "");
      onSaved(nextBio);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <label className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Bio</label>
      <textarea
        value={text}
        rows={4}
        onChange={(e) => setText(e.target.value.slice(0, 512))}
        className="mt-2 w-full resize-none rounded-[22px] border border-white/10 bg-black/40 px-4 py-3 text-sm leading-relaxed text-zinc-100 outline-none ring-phantom-violet/30 transition focus:border-white/25 focus:ring-2"
        placeholder="Neural imprint, mission notes, kinetic poetry…"
      />
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <button
          type="button"
          disabled={busy}
          onClick={() => void save()}
          className="rounded-2xl border border-white/10 bg-white/10 px-5 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-white transition hover:border-phantom-cyan/35 hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? "Sealing…" : "Seal bio"}
        </button>
        {err ? <p className="text-xs text-phantom-danger">{err}</p> : null}
      </div>
    </div>
  );
}
