import { clsx } from "clsx";
import type { ButtonHTMLAttributes } from "react";
import { forwardRef } from "react";

type Variant = "primary" | "ghost";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={clsx(
        "inline-flex items-center justify-center rounded-2xl px-4 py-2.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-phantom-violet/80 disabled:opacity-50",
        variant === "primary" &&
          "bg-gradient-to-r from-phantom-violet to-phantom-violet-soft text-white shadow-glow hover:brightness-110",
        variant === "ghost" &&
          "border border-white/10 bg-transparent text-zinc-300 hover:border-white/20 hover:bg-white/5",
        className,
      )}
      {...props}
    />
  );
});
