"use client";

import { useState } from "react";

export function AddFriendModal({
  active,
  onClose,
  onSubmitted,
}: {
  active: boolean;
  onClose: () => void;
  onSubmitted: () => Promise<void>;
}) {
  const [slug, setSlug] = useState("");
  const [err, setErr] = useState<string | null>(null);

  if (!active) return null;

  const submit = async () => {
    setErr(null);
    const res = await fetch("/api/friends", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        intent: "request",
        username: slug.trim(),
      }),
    });

    let parsed: unknown;
    try {
      parsed = await res.json();
    } catch {
      parsed = null;
    }
    const body =
      typeof parsed === "object" && parsed !== null
        ? (parsed as { ok?: boolean; error?: { message?: string } })
        : undefined;

    if (!res.ok || !body?.ok) {
      const msg =
        typeof body?.error?.message === "string"
          ? body.error.message
          : `Request rejected (${res.status})`;
      setErr(msg);
      return;
    }
    setSlug("");
    await onSubmitted();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 px-6 backdrop-blur-md">
      <div className="w-full max-w-md rounded-[28px] border border-white/10 bg-black/76 p-6 shadow-[0_0_64px_rgba(146,138,255,0.42)]">
        <p className="text-[10px] uppercase tracking-[0.35em] text-phantom-cyan">Social core</p>
        <h2 className="mt-2 text-lg font-semibold text-white">Add operator</h2>
        <p className="mt-2 text-sm text-zinc-500">
          Invite by exact handle (<span className="font-mono text-zinc-300">username</span>).
        </p>
        <input
          autoFocus
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="neon_handle"
          className="mt-4 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none focus:border-phantom-cyan/65"
        />
        {err ? <p className="mt-2 text-xs text-rose-400">{err}</p> : null}
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            className="flex-1 rounded-2xl border border-white/10 bg-transparent px-4 py-2 text-[11px] uppercase tracking-[0.2em] text-zinc-400"
            onClick={onClose}
          >
            abort
          </button>
          <button
            type="button"
            className="flex-1 rounded-2xl border border-phantom-violet bg-phantom-violet/18 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white shadow-glow"
            onClick={() => void submit()}
          >
            ping
          </button>
        </div>
      </div>
    </div>
  );
}
