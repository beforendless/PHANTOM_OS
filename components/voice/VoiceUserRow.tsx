"use client";

import { SpeakingRing } from "@/components/voice/SpeakingRing";

import type { VoiceUser } from "@/hooks/useVoice";

export function VoiceUserRow({
  user,
  isSelf,
  speaking,
}: {
  user: VoiceUser;
  isSelf: boolean;
  speaking: boolean;
}) {
  return (
    <SpeakingRing active={speaking}>
      <div className="flex items-center gap-3 px-3 py-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-phantom-violet/50 to-phantom-graphite text-xs font-semibold text-white">
          {user.displayName.slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">
            {user.displayName}
            {isSelf ? <span className="ml-2 text-[10px] text-phantom-cyan">· you</span> : null}
          </p>
          <p className="text-[10px] uppercase tracking-widest text-zinc-500">
            {user.muted ? "Muted" : "Live"}
            {user.deafened ? " · Deafened" : ""}
          </p>
        </div>
      </div>
    </SpeakingRing>
  );
}
