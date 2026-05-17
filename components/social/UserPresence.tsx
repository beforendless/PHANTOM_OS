"use client";

const tone: Record<string, string> = {
  ONLINE: "shadow-[0_0_14px_rgba(46,230,255,0.7)] bg-phantom-cyan/95",
  IDLE: "shadow-[0_0_14px_rgba(168,169,173,0.45)] bg-zinc-500/95",
  DND: "shadow-[0_0_14px_rgba(146,138,255,0.85)] bg-phantom-violet/95",
  OFFLINE: "bg-zinc-800/95",
};

export function UserPresence({
  state,
  label,
}: {
  state: string;
  label?: string | null;
}) {
  const ring = tone[state] ?? tone.OFFLINE;
  return (
    <div className="flex flex-col gap-0.5 text-right">
      <div className="flex items-center justify-end gap-2">
        <span className={`h-2 w-2 rounded-full ${ring}`} title={state} />
        <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">{state.toLowerCase()}</span>
      </div>
      {label ? <p className="max-w-[200px] truncate text-[11px] text-zinc-400">{label}</p> : null}
    </div>
  );
}
