"use client";

import clsx from "clsx";

export function ImagePreview({ uploadId, className }: { uploadId: string; className?: string }) {
  const src = `/api/uploads/${uploadId}`;
  return (
    <div
      className={clsx(
        "relative max-h-72 overflow-hidden rounded-2xl border border-phantom-violet/30 bg-black/40 shadow-[0_0_24px_rgba(107,92,255,0.35)] backdrop-blur-sm",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" loading="lazy" src={src} className="max-h-72 w-full object-contain" />
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-black/55" />
    </div>
  );
}
