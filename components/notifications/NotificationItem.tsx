"use client";

export function NotificationItem({
  type,
  title,
  content,
  unread,
  onOpen,
}: {
  type: string;
  title: string | null;
  content: string | null;
  unread: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`w-full rounded-xl border px-4 py-3 text-left transition ${
        unread
          ? "border-phantom-cyan/65 bg-black/76 shadow-[0_0_32px_rgba(46,230,255,0.08)]"
          : "border-white/8 bg-black/62"
      }`}
    >
      <p className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">{type.replace(/_/g, " ")}</p>
      {title ? <p className="mt-1 text-sm font-medium text-white">{title}</p> : null}
      {content ? <p className="mt-1 line-clamp-2 text-xs text-zinc-400">{content}</p> : null}
    </button>
  );
}
