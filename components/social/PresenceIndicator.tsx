"use client";

const glow: Record<string, string> = {
  ONLINE: "bg-emerald-400 shadow-[0_0_14px_rgba(46,230,255,0.95)]",
  IDLE: "bg-zinc-500 shadow-[0_0_14px_rgba(150,161,173,0.45)]",
  DND: "bg-phantom-violet shadow-[0_0_14px_rgba(146,138,255,0.8)]",
  OFFLINE: "bg-zinc-800",
};

export function PresenceIndicator({ state }: { state: string }) {
  const c = glow[state] ?? glow.OFFLINE;
  return <span title={state} className={`inline-block h-2 w-2 rounded-full ring-2 ring-black/70 ${c}`} />;
}
