"use client";

import { clsx } from "clsx";

export function SpeakingRing({ active, children }: { active: boolean; children: React.ReactNode }) {
  return (
    <div
      className={clsx(
        "relative rounded-2xl p-[2px] transition duration-300",
        active ? "bg-gradient-to-br from-phantom-cyan/70 via-phantom-violet/50 to-phantom-violet/20 shadow-glow-cyan" : "bg-transparent",
      )}
    >
      <div className="rounded-[14px] bg-phantom-graphite/90">{children}</div>
    </div>
  );
}
