import { shellAccentGlow } from "@/lib/accent-ui";

const items = [
  { id: "kernel", label: "Kernel" },
  { id: "nexus", label: "Nexus" },
  { id: "vault", label: "Vault" },
  { id: "signal", label: "Signal" },
];

export function Sidebar({ accent }: { accent: string }) {
  const halo = shellAccentGlow(accent);
  return (
    <aside className="relative z-20 flex w-[76px] flex-col border-r border-white/5 bg-phantom-obsidian/90 py-8 backdrop-blur-xl">
      <div className={`mx-auto mb-10 h-10 w-10 rounded-2xl opacity-95 shadow-glow transition ${halo}`} />
      <nav className="flex flex-1 flex-col gap-3 px-2">
        {items.map((it, idx) => (
          <button
            key={it.id}
            type="button"
            title={it.label}
            className={`group relative flex h-12 items-center justify-center rounded-2xl border text-[10px] font-semibold uppercase tracking-widest transition ${
              idx === 0
                ? "border-white/15 bg-white/10 text-white shadow-[0_0_24px_rgba(107,92,255,0.25)]"
                : "border-transparent bg-phantom-graphite/60 text-zinc-500 hover:border-white/10 hover:text-zinc-200"
            }`}
          >
            <span className="absolute left-0 top-1/2 hidden h-8 w-px -translate-y-1/2 bg-phantom-cyan/80 shadow-glow-cyan group-hover:block" />
            {it.label.slice(0, 2)}
          </button>
        ))}
      </nav>
      <div className="mx-auto mt-6 h-2 w-2 rounded-full bg-phantom-signal shadow-glow-cyan" />
    </aside>
  );
}
