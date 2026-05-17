"use client";

import { clsx } from "clsx";

import type { ChatVoiceChannel } from "@/lib/chat-types";

export function VoiceChannelList({
  channels,
  selectedId,
  joinedId,
  onSelect,
}: {
  channels: ChatVoiceChannel[];
  selectedId: string | null;
  joinedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (channels.length === 0) {
    return (
      <p className="px-3 py-4 text-center text-[11px] text-zinc-500">No voice relays in this space.</p>
    );
  }
  return (
    <div className="px-2 py-2">
      <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.35em] text-phantom-violet-soft/80">
        Voice
      </p>
      <div className="flex flex-col gap-1">
        {channels.map((ch) => {
          const active = ch.id === selectedId;
          const live = ch.id === joinedId;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => onSelect(ch.id)}
              className={clsx(
                "flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left text-sm transition",
                active
                  ? "border border-phantom-cyan/30 bg-white/10 text-white shadow-glow-cyan"
                  : "border border-transparent text-zinc-400 hover:bg-white/5 hover:text-zinc-100",
              )}
            >
              <span className="truncate">{ch.name}</span>
              {live ? (
                <span className="ml-2 h-2 w-2 shrink-0 rounded-full bg-phantom-signal shadow-glow-cyan" />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
