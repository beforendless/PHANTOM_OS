"use client";

import { clsx } from "clsx";

const PRESETS = ["✦", "👍", "❤", "⚡"];

export function ReactionBar({
  onPick,
  activeEmoji,
  disabled,
}: {
  onPick: (emoji: string) => void;
  activeEmoji?: string | null;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-1">
      {PRESETS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          disabled={disabled}
          onClick={() => onPick(emoji)}
          className={clsx(
            "rounded-lg px-2 py-1 text-sm transition",
            activeEmoji === emoji
              ? "bg-phantom-violet/25 text-phantom-cyan shadow-glow-cyan"
              : "text-zinc-400 hover:bg-white/5 hover:text-white",
            disabled && "opacity-40",
          )}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
