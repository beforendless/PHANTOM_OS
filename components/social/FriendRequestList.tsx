"use client";

export function FriendRequestList({
  incoming,
  onRefresh,
}: {
  incoming: { id: string; requester: { id: string; username: string; displayName: string } }[];
  onRefresh: () => Promise<void>;
}) {
  const act = async (friendshipId: string, action: "accept" | "decline") => {
    await fetch("/api/friends/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ friendshipId, action }),
    });
    await onRefresh();
  };

  if (!incoming.length) return null;

  return (
    <div className="mb-3 rounded-2xl border border-phantom-cyan/40 bg-black/55 p-3 shadow-[0_0_32px_rgba(46,230,255,0.12)]">
      <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-phantom-cyan/85">Ingress</p>
      <div className="mt-3 flex flex-col gap-3">
        {incoming.map((r) => (
          <div key={r.id} className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
            <p className="text-xs font-medium text-white">{r.requester.displayName}</p>
            <p className="mt-1 text-[10px] text-zinc-500">@{r.requester.username}</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => void act(r.id, "accept")}
                className="flex-1 rounded-lg border border-phantom-cyan/55 bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-emerald-200"
              >
                accept
              </button>
              <button
                type="button"
                onClick={() => void act(r.id, "decline")}
                className="flex-1 rounded-lg border border-white/15 bg-transparent px-2 py-1 text-[10px] uppercase tracking-widest text-zinc-500"
              >
                decline
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
