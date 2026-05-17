import { clsx } from "clsx";
import type { HTMLAttributes } from "react";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx(
        "rounded-3xl border border-white/10 bg-phantom-steel/50 p-6 shadow-[0_0_0_1px_rgba(255,255,255,0.04)]",
        className,
      )}
      {...props}
    />
  );
}
