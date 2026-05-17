"use client";

import type { UserRole } from "@prisma/client";
import clsx from "clsx";

const styles: Record<UserRole, string> = {
  OWNER: "border-phantom-violet/55 text-phantom-violet-soft shadow-[0_0_12px_rgba(107,92,255,0.35)]",
  ADMIN: "border-phantom-cyan/40 text-phantom-cyan",
  MEMBER: "border-white/15 text-zinc-200",
  GUEST: "border-white/10 text-zinc-500",
};

export function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span
      className={clsx(
        "inline-flex rounded-lg border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest",
        styles[role],
      )}
    >
      {role.toLowerCase()}
    </span>
  );
}
