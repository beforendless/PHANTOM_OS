"use client";

import clsx from "clsx";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function CreateInviteModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [maxUses, setMaxUses] = useState("1");
  const [expiresInDays, setExpiresInDays] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const daysParsed = expiresInDays.trim() ? Number(expiresInDays) : null;
      const res = await fetch("/api/invites", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxUses: Number(maxUses),
          expiresInDays: daysParsed !== null && Number.isFinite(daysParsed) ? daysParsed : null,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: { message?: string };
        data?: { code?: string };
      };
      if (!res.ok || !json.ok) {
        setErr(json.error?.message ?? "Mint failed");
        return;
      }
      onCreated();
      onClose();
      setExpiresInDays("");
      setMaxUses("1");
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-md">
      <div
        className={clsx(
          "w-full max-w-md rounded-3xl border border-white/10 bg-phantom-obsidian/95 p-6 shadow-[0_0_60px_rgba(107,92,255,0.25)]",
        )}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-[0.35em] text-white">Forge invite</h3>
          <button type="button" className="text-xs text-zinc-500 hover:text-white" onClick={onClose}>
            ✕
          </button>
        </div>
        <form className="space-y-5" onSubmit={submit}>
          <Input label="Capacity" hint="Uses before relic burns" value={maxUses} onChange={(ev) => setMaxUses(ev.target.value)} />
          <Input
            label="Sunset · days"
            hint="Blank = never expires"
            value={expiresInDays}
            onChange={(ev) => setExpiresInDays(ev.target.value)}
            placeholder="e.g. 14"
          />
          {err ? <p className="text-xs text-phantom-danger">{err}</p> : null}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Minting…" : "Seal relic"}
          </Button>
        </form>
      </div>
    </div>
  );
}
