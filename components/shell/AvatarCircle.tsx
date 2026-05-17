"use client";

type AvatarCircleProps = {
  src?: string | null;
  username: string;
  size?: number;
};

/** Same-origin `/api/uploads/...` thumbnails — avoids next/image remotePatterns churn. */
export function AvatarCircle({ src, username, size = 36 }: AvatarCircleProps) {
  const initials = (username.trim().slice(0, 2) || "PH").toUpperCase();

  if (src) {
    return (
      <span
        className="block overflow-hidden rounded-2xl border border-white/10 bg-phantom-graphite shadow-inner"
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" width={size} height={size} className="h-full w-full object-cover" />
      </span>
    );
  }

  return (
    <span
      className="flex items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-[10px] font-semibold tracking-tight text-white shadow-inner"
      style={{ width: size, height: size }}
      aria-hidden
    >
      {initials}
    </span>
  );
}
