"use client";

export function UnreadBadge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="absolute -right-1 -top-1 grid min-h-[17px] min-w-[17px] place-items-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white shadow-glow ring-2 ring-black/80">
      {count > 9 ? "+9" : count}
    </span>
  );
}
