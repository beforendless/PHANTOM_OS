"use client";

import { useCallback, useEffect, useState } from "react";

import { AddFriendModal } from "@/components/social/AddFriendModal";
import { FriendRequestList } from "@/components/social/FriendRequestList";
import { FriendsList } from "@/components/social/FriendsList";
import { usePeersPresence } from "@/hooks/usePeersPresence";

type Payload = {
  friends: {
    friendshipId: string;
    peer: {
      id: string;
      username: string;
      displayName: string;
      avatarUrl?: string | null;
    };
  }[];
};

type IncomingRow = { id: string; requester: { id: string; username: string; displayName: string } };

export function PhantomFriendsColumn({ userId }: { userId: string }) {
  void userId;

  const [friends, setFriends] = useState<Payload["friends"]>([]);
  const [incoming, setIncoming] = useState<IncomingRow[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const loadAll = useCallback(async () => {
    const [fRes, rRes] = await Promise.all([fetch("/api/friends"), fetch("/api/friends/requests")]);

    let fjParsed: unknown;
    try {
      fjParsed = await fRes.json();
    } catch {
      fjParsed = null;
    }

    let rjParsed: unknown;
    try {
      rjParsed = await rRes.json();
    } catch {
      rjParsed = null;
    }

    const fj =
      typeof fjParsed === "object" && fjParsed !== null
        ? (fjParsed as { ok?: boolean; data?: Payload })
        : undefined;
    const rj =
      typeof rjParsed === "object" && rjParsed !== null
        ? (rjParsed as { ok?: boolean; data?: { incoming?: IncomingRow[] } })
        : undefined;
    setFriends(Array.isArray(fj?.data?.friends) ? fj.data!.friends! : []);
    setIncoming(Array.isArray(rj?.data?.incoming) ? rj.data!.incoming! : []);
  }, []);

  useEffect(() => {
    void loadAll();
    const iv = window.setInterval(() => void loadAll(), 92_000);
    return () => window.clearInterval(iv);
  }, [loadAll]);

  const peers = friends.map((f) => f.peer.id);
  const presence = usePeersPresence(peers);

  return (
    <aside className="flex h-full w-52 shrink-0 flex-col rounded-3xl border border-white/5 bg-phantom-graphite/82 p-4 shadow-[0_0_40px_rgba(146,138,255,0.06)] backdrop-blur-3xl">
      <div className="mb-3 flex items-start justify-between gap-2 border-b border-white/5 pb-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-phantom-cyan">Contacts</p>
          <p className="mt-2 text-[10px] text-zinc-500">Phantom mesh · realtime</p>
        </div>
        <button
          type="button"
          title="invite"
          className="rounded-xl border border-phantom-violet/95 bg-black/73 px-2 py-2 text-[10px] uppercase tracking-[0.16em] text-white shadow-[0_0_24px_rgba(146,138,255,0.52)] hover:border-white/85"
          onClick={() => setModalOpen(true)}
        >
          add
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        <FriendRequestList incoming={incoming} onRefresh={loadAll} />
        <FriendsList rows={friends} presence={presence} reload={loadAll} />
      </div>

      <AddFriendModal active={modalOpen} onClose={() => setModalOpen(false)} onSubmitted={loadAll} />
    </aside>
  );
}
