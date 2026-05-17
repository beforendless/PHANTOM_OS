/** Tailwind-ish class tuples for phantom shell accents */
export function shellAccentGlow(accent: string) {
  if (accent === "cyan")
    return "bg-gradient-to-br from-phantom-cyan via-phantom-violet-soft to-phantom-violet shadow-glow-cyan";
  if (accent === "signal")
    return "bg-gradient-to-br from-phantom-signal via-phantom-violet-soft to-phantom-violet shadow-[0_0_32px_rgba(27,224,196,0.35)]";
  return "bg-gradient-to-br from-phantom-violet to-phantom-cyan shadow-glow";
}

export function softAccentUnderline(accent: string) {
  if (accent === "cyan") return "hover:text-phantom-cyan hover:underline-offset-4";
  if (accent === "signal") return "hover:text-phantom-signal hover:underline-offset-4";
  return "hover:text-phantom-violet-soft hover:underline-offset-4";
}
