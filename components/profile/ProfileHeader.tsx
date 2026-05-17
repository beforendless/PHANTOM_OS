"use client";

import type { PublicProfileVm } from "@/components/profile/ProfileCard";

import { AvatarCircle } from "@/components/shell/AvatarCircle";

/** Compact marquee for embedded layouts (friends column future use). */
export function ProfileHeader({ profile }: { profile: Pick<PublicProfileVm, "username" | "displayName" | "avatarUrl" | "presenceStatus"> }) {
  const display = profile.displayName?.trim() || profile.username;

  return (
    <header className="flex items-center gap-4 rounded-3xl border border-white/10 bg-black/35 px-4 py-4">
      <AvatarCircle src={profile.avatarUrl} username={profile.username} size={52} />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-white">{display}</p>
        <p className="truncate text-xs text-zinc-500">@{profile.username}</p>
        <p className="mt-2 text-[10px] uppercase tracking-[0.25em] text-zinc-600">
          Sheaf · {profile.presenceStatus.toLowerCase()}
        </p>
      </div>
    </header>
  );
}
