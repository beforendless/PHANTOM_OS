"use client";

export function TypingIndicator({ names }: { names: string[] }) {
  if (names.length === 0) return null;
  const label = names.length === 1 ? `${names[0]} is composing` : `${names.join(", ")} are composing`;
  return (
    <div className="border-t border-white/5 bg-phantom-graphite/40 px-4 py-2 text-[11px] uppercase tracking-[0.2em] text-phantom-cyan/80">
      {label}
      <span className="ml-2 inline-flex gap-0.5 align-middle">
        <span className="h-1 w-1 animate-pulse rounded-full bg-phantom-cyan" />
        <span className="h-1 w-1 animate-pulse rounded-full bg-phantom-violet [animation-delay:120ms]" />
        <span className="h-1 w-1 animate-pulse rounded-full bg-phantom-signal [animation-delay:240ms]" />
      </span>
    </div>
  );
}
