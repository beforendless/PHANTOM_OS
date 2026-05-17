import { clsx } from "clsx";
import type { InputHTMLAttributes } from "react";
import { forwardRef } from "react";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, label, hint, id, ...props },
  ref,
) {
  const lid = id ?? label.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="space-y-1.5">
      <label htmlFor={lid} className="text-xs font-medium text-zinc-400">
        {label}
      </label>
      <input
        ref={ref}
        id={lid}
        className={clsx(
          "w-full rounded-2xl border border-white/10 bg-phantom-graphite/90 px-4 py-3 text-sm text-white shadow-inner outline-none transition placeholder:text-zinc-600 focus:border-phantom-violet/50 focus:ring-1 focus:ring-phantom-violet/40",
          className,
        )}
        {...props}
      />
      {hint ? <p className="text-[10px] text-zinc-500">{hint}</p> : null}
    </div>
  );
});
