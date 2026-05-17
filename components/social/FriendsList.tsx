"use client";

import type { PresenceShape } from "@/hooks/usePeersPresence";

import { FriendCard } from "@/components/social/FriendCard";

export function FriendsList({
  rows,
  presence,
  reload,
}: {
  rows: { friendshipId: string; peer: { id: string; username: string; displayName: string | null; avatarUrl?: string | null } }[];
  presence: Record<string, PresenceShape>;
  reload: () => Promise<void>;
}) {
  const removeFriend = async (peerId: string) => {
    await fetch(`/api/friends/${encodeURIComponent(peerId)}`, { method: "DELETE" });
    await reload();
  };

  if (!rows.length) {
    return (
      <p className="px-3 text-[11px] leading-relaxed text-zinc-500">
        Silence on the lattice. Invite an operator via add link.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {rows.map(({ friendshipId: _fid, peer }) => (
        <li key={peer.id}>
          <FriendCard
            peer={peer}
            presence={presence[peer.id]}
            onRemove={() => removeFriend(peer.id)}
          />
        </li>
      ))}
    </ul>
  );
}
