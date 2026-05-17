"use client";

import Link from "next/link";

const links = [
  { id: "profile", label: "Profile aura" },
  { id: "account", label: "Citadel identity" },
  { id: "privacy", label: "Privacy shields" },
  { id: "notifications", label: "Signal relays" },
  { id: "appearance", label: "Visual lattice" },
  { id: "voice", label: "Voice conduit" },
  { id: "shortcuts", label: "Shortcuts" },
];

export function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 lg:flex-row lg:gap-16">
      <aside className="lg:w-56 lg:shrink-0">
        <div className="sticky top-20 space-y-4 rounded-3xl border border-white/10 bg-phantom-graphite/85 p-5 backdrop-blur-xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-phantom-cyan/85">Citadel prefs</p>
          <nav className="flex flex-col gap-1">
            {links.map((it) => (
              <Link
                key={it.id}
                href={`#${it.id}`}
                className="rounded-2xl px-3 py-2 text-xs text-zinc-400 transition hover:bg-white/5 hover:text-white"
              >
                {it.label}
              </Link>
            ))}
          </nav>
          <Link
            href="/profile"
            className="inline-flex w-full items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-200 transition hover:border-phantom-cyan/35 hover:bg-white/10"
          >
            Open portrait
          </Link>
        </div>
      </aside>
      <section className="min-w-0 flex-1 space-y-6">{children}</section>
    </div>
  );
}
