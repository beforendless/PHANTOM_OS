"use client";

import { useCallback, useRef, useState } from "react";

import type { MeProjection } from "@/lib/me-serialize";

import { AvatarCircle } from "@/components/shell/AvatarCircle";

export function AvatarUploader({
  avatarUrl,
  username,
  onUploaded,
}: {
  avatarUrl: string | null;
  username: string;
  onUploaded?: (next: MeProjection) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const onPick = useCallback(async () => {
    const inp = inputRef.current;
    if (!inp?.files?.[0]) return;
    const file = inp.files[0];
    const fd = new FormData();
    fd.append("file", file);

    setBusy(true);
    setErr(null);

    try {
      const res = await fetch("/api/me/avatar", { method: "POST", body: fd });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: { avatarUrl?: string };
        error?: { message?: string };
      };

      inp.value = "";

      if (!res.ok || !json.ok || !json.data?.avatarUrl) {
        setErr(json.error?.message ?? "Avatar upload declined");
        return;
      }

      const meRes = await fetch("/api/me");
      const meJson = (await meRes.json()) as {
        ok?: boolean;
        data?: { user?: MeProjection };
        error?: { message?: string };
      };
      if (!meJson.ok || !meJson.data?.user) {
        setErr(meJson.error?.message ?? "Updated but mirror sync failed — refresh manually.");
        return;
      }

      onUploaded?.(meJson.data.user);
    } finally {
      setBusy(false);
    }
  }, [onUploaded]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <AvatarCircle src={avatarUrl} username={username} size={96} />
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-zinc-500">Avatar vault</p>
          <p className="mt-3 text-xs leading-relaxed text-zinc-400">
            Signed PNG / JPG / WebP / GIF, routed through the existing vault ingest. Clearing requires support today —
            overwrite by uploading a fresher likeness.
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
            className="hidden"
            onChange={() => void onPick()}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="mt-4 rounded-2xl border border-white/10 bg-white/10 px-5 py-2 text-xs font-semibold uppercase tracking-[0.26em] text-white transition hover:border-phantom-cyan/35 disabled:opacity-40"
          >
            {busy ? "Uploading…" : "Stream portrait"}
          </button>
          {err ? <p className="mt-2 text-xs text-phantom-danger">{err}</p> : null}
        </div>
      </div>
    </div>
  );
}
