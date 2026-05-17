"use client";

import type { PresenceShape } from "@/hooks/usePeersPresence";

import { PresenceIndicator } from "@/components/social/PresenceIndicator";

type Peer = {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl?: string | null;
};

export function FriendCard({
  peer,
  presence,
  onRemove,
}: {
  peer: Peer;
  presence?: PresenceShape;
  onRemove: () => Promise<void>;
}) {
  return (
    <div className="group flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2">
      <div className="relative">
        <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-white/25 to-transparent" />
        <div className="absolute -bottom-0.5 -right-0.5">
          <PresenceIndicator state={presence?.state ?? "OFFLINE"} />
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-white">{peer.displayName?.trim() || peer.username}</p>
        <p className="truncate text-[10px] uppercase tracking-[0.16em] text-zinc-500">@{peer.username}</p>
      </div>
      <button
        type="button"
        title="unlink"
        onClick={() => void onRemove()}
        className="opacity-40 transition hover:opacity-100 text-[10px] uppercase tracking-widest text-rose-300/90"
      >
        cut
      </button>
    </div>
  );
}
