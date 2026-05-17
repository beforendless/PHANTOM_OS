"use client";

import type { PrivacySettingsWire } from "@/lib/user-settings";

import Link from "next/link";

import { AvatarCircle } from "@/components/shell/AvatarCircle";

export type PublicProfileVm = {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  role: string;
  bio: string | null;
  customStatus: string | null;
  presenceStatus: string;
  createdAtIso: string;
  privacy?: PrivacySettingsWire;
};

export function ProfileCard({
  profile,
  isSelf,
  presenceLabel,
}: {
  profile: PublicProfileVm;
  isSelf: boolean;
  /** Live presence stub from websocket / activity foundation */
  presenceLabel?: string;
}) {
  const display = profile.displayName?.trim() || profile.username;
  const showOnline = profile.privacy?.showOnlineStatus !== false;

  return (
    <article className="overflow-hidden rounded-[32px] border border-white/10 bg-phantom-graphite/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-2xl">
      <div className="grid gap-0 md:grid-cols-[200px_minmax(0,1fr)]">
        <div className="flex flex-col items-center border-b border-white/5 bg-gradient-to-br from-phantom-violet/22 via-transparent to-phantom-cyan/14 p-8 md:border-b-0 md:border-r">
          <AvatarCircle src={profile.avatarUrl} username={profile.username} size={120} />
          <p className="mt-8 text-[10px] uppercase tracking-[0.45em] text-zinc-500">Portrait glyph</p>
          <p className="mt-3 text-center text-xs text-zinc-400">{isSelf ? "Private lattice" : "Public sheath"}</p>
        </div>

        <div className="space-y-5 p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-white">{display}</h1>
              <p className="mt-2 text-sm text-zinc-500">@{profile.username}</p>
              {profile.customStatus?.trim() ? (
                <p className="mt-3 max-w-xl text-sm italic text-zinc-300">“{profile.customStatus.trim()}”</p>
              ) : null}
            </div>
            <div className="text-right">
              <span className="inline-flex rounded-full border border-white/10 bg-black/35 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-phantom-cyan/95">
                {profile.role.toLowerCase()}
              </span>
              {showOnline && presenceLabel ? (
                <p className="mt-3 text-xs text-phantom-signal">{presenceLabel}</p>
              ) : showOnline ? (
                <p className="mt-3 text-xs text-zinc-500">Sheaf: {profile.presenceStatus.toLowerCase()}</p>
              ) : (
                <p className="mt-3 text-xs text-zinc-600">Presence withheld by lattice policy</p>
              )}
            </div>
          </div>

          {profile.bio?.trim() ? (
            <p className="rounded-[22px] border border-white/8 bg-black/30 px-4 py-4 text-sm leading-relaxed text-zinc-300">
              {profile.bio.trim()}
            </p>
          ) : (
            <p className="rounded-[22px] border border-white/8 border-dashed bg-black/20 px-4 py-8 text-center text-sm text-zinc-500">
              No bio inscribed yet — {isSelf ? "shape your myth in preferences." : "blank slate operative."}
            </p>
          )}

          <p className="text-xs text-zinc-600">
            Joined constellation{" "}
            <span className="text-zinc-400">
              {new Date(profile.createdAtIso).toLocaleDateString(undefined, {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </p>

          {isSelf ? (
            <div className="flex flex-wrap gap-3 pt-4">
              <Link
                href="/settings"
                className="rounded-2xl border border-white/10 bg-white/10 px-5 py-2 text-xs font-semibold uppercase tracking-[0.26em] text-white transition hover:border-phantom-cyan/35"
              >
                Refine glyphs
              </Link>
              <Link href="/app" className="rounded-2xl border border-white/10 px-5 py-2 text-xs uppercase tracking-[0.22em] text-zinc-400 transition hover:border-white/20 hover:text-white">
                Return lattice
              </Link>
            </div>
          ) : (
            <p className="pt-4 text-[11px] uppercase tracking-[0.25em] text-zinc-600">Read-only citadel dossier</p>
          )}
        </div>
      </div>
    </article>
  );
}
