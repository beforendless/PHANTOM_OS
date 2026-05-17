"use client";

export function UploadProgress({ value }: { value: number }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div className="rounded-full border border-white/10 bg-phantom-obsidian/80 p-[3px]">
      <div
        className="h-2 rounded-full bg-gradient-to-r from-phantom-violet via-phantom-cyan to-phantom-signal transition-[width]"
        style={{ width: `${pct}%`, boxShadow: "0 0 12px rgba(46,230,255,0.25)" }}
      />
    </div>
  );
}
