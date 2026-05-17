"use client";

import clsx from "clsx";

export type AdminNav = "overview" | "users" | "spaces" | "uploads" | "invites" | "audit" | "moderation";

const items: { id: AdminNav; label: string; hint: string }[] = [
  { id: "overview", label: "Overview", hint: "Pulse" },
  { id: "users", label: "Operators", hint: "Identity" },
  { id: "spaces", label: "Lattice", hint: "Spaces" },
  { id: "uploads", label: "Vault", hint: "Files" },
  { id: "moderation", label: "Strike", hint: "Purge" },
  { id: "invites", label: "Relics", hint: "Keys" },
  { id: "audit", label: "Ledger", hint: "Trail" },
];

export function AdminSidebar({
  active,
  onSelect,
}: {
  active: AdminNav;
  onSelect: (id: AdminNav) => void;
}) {
  return (
    <aside className="flex w-full flex-col gap-1 rounded-2xl border border-white/10 bg-gradient-to-b from-black/55 to-phantom-graphite/60 p-3 shadow-[0_20px_60px_rgba(0,0,0,0.65)] backdrop-blur-2xl lg:w-56">
      <p className="px-2 pb-3 text-[10px] font-semibold uppercase tracking-[0.45em] text-phantom-cyan/75">
        Command
      </p>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelect(item.id)}
          className={clsx(
            "rounded-xl px-3 py-2.5 text-left transition",
            active === item.id
              ? "border border-phantom-violet/45 bg-phantom-violet/15 text-white shadow-glow"
              : "border border-transparent text-zinc-400 hover:border-white/10 hover:bg-white/5 hover:text-zinc-100",
          )}
        >
          <span className="block text-sm font-medium tracking-tight">{item.label}</span>
          <span className="text-[9px] uppercase tracking-[0.3em] text-zinc-600">{item.hint}</span>
        </button>
      ))}
    </aside>
  );
}
