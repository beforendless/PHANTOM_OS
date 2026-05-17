"use client";

import { clsx } from "clsx";

import type { ChatSpace } from "@/lib/chat-types";

export function ChannelList({
  space,
  activeChannelId,
  onSelectChannel,
  unread,
}: {
  space: ChatSpace | null;
  activeChannelId: string | null;
  onSelectChannel: (id: string) => void;
  unread: Record<string, number>;
}) {
  if (!space) {
    return (
      <div className="flex h-full items-center justify-center px-4 text-center text-sm text-zinc-500">
        No linked spaces yet.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-1 px-2 py-3">
      <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.35em] text-phantom-cyan/70">
        Channels
      </p>
      {space.textChannels.map((ch) => {
        const count = unread[ch.id] ?? 0;
        const active = ch.id === activeChannelId;
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => onSelectChannel(ch.id)}
            className={clsx(
              "flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-left text-sm transition",
              active
                ? "bg-white/10 text-white shadow-glow"
                : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100",
            )}
          >
            <span className="truncate">{ch.name}</span>
            {count > 0 ? (
              <span className="ml-2 rounded-full bg-phantom-violet/40 px-2 py-0.5 text-[10px] font-semibold text-white">
                {count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
