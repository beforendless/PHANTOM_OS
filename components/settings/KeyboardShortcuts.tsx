"use client";

export function KeyboardShortcuts() {
  const rows = [
    { combo: "/ then focus composer", hint: "Global entry for channel beam (planned)" },
    { combo: "Ctrl + K", hint: "Command palette scaffolding" },
    { combo: "Ctrl + Shift + A", hint: "Audio panel quick toggle foundation" },
    { combo: "Esc", hint: "Dismiss modals across PHANTOM layer" },
  ];

  return (
    <section
      id="shortcuts"
      className="scroll-mt-28 rounded-[28px] border border-white/10 bg-black/35 p-6 backdrop-blur-2xl sm:p-8"
    >
      <header className="mb-8 border-b border-white/5 pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-phantom-cyan/85">Kinetic glyphs</p>
        <h2 className="mt-3 text-xl font-semibold text-white">Keyboard lattice</h2>
      </header>
      <p className="text-xs leading-relaxed text-zinc-500">
        Bindings propagate through the graphite shell progressively. Listed sequences are honoured by future command
        routing — nothing here hijacks chat input today.
      </p>
      <div className="mt-8 space-y-3">
        {rows.map((r) => (
          <div key={r.combo} className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-white/8 bg-black/40 px-4 py-4">
            <code className="rounded-xl border border-white/10 bg-black/55 px-3 py-1 text-xs font-mono text-phantom-cyan/95">
              {r.combo}
            </code>
            <p className="text-xs text-zinc-400">{r.hint}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
