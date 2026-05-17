"use client";

import clsx from "clsx";

import type { ChatAttachment } from "@/lib/chat-types";

function humanSize(n: number) {
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${n} B`;
}

export function FileCard({
  attachment,
  className,
}: {
  attachment: ChatAttachment;
  className?: string;
}) {
  const href = `/api/uploads/${attachment.id}`;
  return (
    <a
      href={href}
      className={clsx(
        "flex max-w-[min(100%,360px)] items-center gap-3 rounded-2xl border border-white/10 bg-phantom-graphite/80 px-3 py-2 text-left transition hover:border-phantom-cyan/40 hover:shadow-[0_0_18px_rgba(46,230,255,0.15)]",
        className,
      )}
    >
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl border border-white/10 bg-phantom-obsidian font-mono text-[10px] uppercase text-zinc-400">
        {attachment.mimeType.split("/")[1]?.slice(0, 6) ?? "file"}
      </span>
      <span className="min-w-0 flex-1">
        <span className="truncate text-xs font-medium text-white">{attachment.originalName}</span>
        <span className="mt-0.5 block text-[10px] uppercase tracking-[0.2em] text-zinc-500">
          {humanSize(attachment.size)}
        </span>
      </span>
    </a>
  );
}
