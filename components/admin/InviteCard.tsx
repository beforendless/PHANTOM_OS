"use client";

import clsx from "clsx";

export type InviteRow = {
  id: string;
  code: string;
  maxUses: number;
  currentUses: number;
  revoked: boolean;
  expiresAt: string | null;
  createdAt: string;
  createdBy: { id: string; username: string; displayName: string } | null;
  spaceId: string | null;
};

export function InviteCard({
  row,
  onChanged,
}: {
  row: InviteRow;
  onChanged: () => void;
}) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(row.code);
    } catch {
      /* noop */
    }
  }

  async function setRevoked(val: boolean) {
    await fetch(`/api/invites/${row.id}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revoked: val }),
    });
    onChanged();
  }

  const usage = `${row.currentUses} / ${row.maxUses}`;
  const expLabel = row.expiresAt ? new Date(row.expiresAt).toLocaleDateString() : "∞";

  return (
    <div
      className={clsx(
        "rounded-2xl border border-white/10 bg-phantom-graphite/85 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-xl transition",
        row.revoked ? "opacity-60" : "hover:border-phantom-violet/35",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] tracking-[0.25em] text-phantom-cyan/85">{row.code}</p>
          <p className="mt-2 text-[10px] uppercase tracking-[0.35em] text-zinc-500">
            uses {usage} · stops {expLabel}
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">
            minted · {new Date(row.createdAt).toLocaleString()}
            {row.createdBy ? ` · ${row.createdBy.username}` : ""}
          </p>
          {row.revoked ? (
            <p className="mt-3 text-[10px] font-semibold uppercase tracking-widest text-phantom-danger">
              revoked
            </p>
          ) : null}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void copy()}
            className="rounded-xl border border-white/10 px-3 py-1 text-[10px] uppercase tracking-widest text-zinc-200 transition hover:border-phantom-cyan/40 hover:text-white"
          >
            Copy
          </button>
          {!row.revoked ? (
            <button
              type="button"
              onClick={() => void setRevoked(true)}
              className="rounded-xl border border-phantom-danger/40 px-3 py-1 text-[10px] uppercase tracking-widest text-phantom-danger/90 hover:bg-phantom-danger/10"
            >
              Revoke
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void setRevoked(false)}
              className="rounded-xl border border-white/10 px-3 py-1 text-[10px] uppercase tracking-widest text-zinc-400 hover:border-phantom-cyan/30"
            >
              Restore
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
