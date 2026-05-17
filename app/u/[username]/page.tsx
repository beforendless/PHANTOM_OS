import { notFound } from "next/navigation";

import { ProfileCard } from "@/components/profile/ProfileCard";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { AppShell } from "@/components/shell/AppShell";
import { getCurrentUser } from "@/lib/auth";
import { displayHandle } from "@/lib/me-display";
import { prisma } from "@/lib/prisma";
import type { PrivacySettingsWire } from "@/lib/user-settings";
import { mergePrivacySettings } from "@/lib/user-settings";

type Params = { username: string };

export default async function PublicProfilePage(props: { params: Promise<Params> }) {
  const { username: rawName } = await props.params;
  const username = decodeURIComponent(rawName.trim().toLowerCase());

  const target = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      displayName: true,
      role: true,
      avatarUrl: true,
      bio: true,
      customStatus: true,
      presenceStatus: true,
      createdAt: true,
      privacySettings: true,
    },
  });

  if (!target) notFound();

  const viewer = await getCurrentUser();
  const viewerLabel = viewer
    ? displayHandle({ displayName: viewer.displayName, username: viewer.username })
    : "Guest";

  const privacy = mergePrivacySettings(target.privacySettings as PrivacySettingsWire | null | undefined, {});

  if (viewer) {
    const isSelf = viewer.id === target.id;

    const shellUser = viewer;

    const profileVm = {
      id: target.id,
      username: target.username,
      displayName: target.displayName,
      avatarUrl: target.avatarUrl,
      role: String(target.role),
      bio: target.bio,
      customStatus: target.customStatus,
      presenceStatus: String(target.presenceStatus),
      createdAtIso: target.createdAt.toISOString(),
      privacy,
    };

    return (
      <AppShell
        username={shellUser.username}
        displayName={viewerLabel}
        role={viewer.role}
        email={viewer.email}
        userId={viewer.id}
        avatarUrl={viewer.avatarUrl}
        accentColor={viewer.accentColor}
        reducedMotion={viewer.reducedMotion}
        compactUi={viewer.compactUi}
        customStatus={viewer.customStatus}
      >
        <div className="mx-auto max-w-5xl pb-24">
          <ProfileHeader
            profile={{
              username: target.username,
              displayName: target.displayName,
              avatarUrl: target.avatarUrl,
              presenceStatus: String(target.presenceStatus),
            }}
          />

          <div className="mt-8 space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-phantom-cyan/85">Public dossier</p>

            <ProfileCard
              isSelf={isSelf}
              presenceLabel={privacy.showOnlineStatus ? "Presence sheath visible" : "Presence cloaked"}
              profile={profileVm}
            />

            {!isSelf ? (
              <p className="text-[11px] uppercase tracking-[0.25em] text-zinc-600">
                Viewing @{target.username}&apos;s sheath — reciprocity optics respect privacy JSON.
              </p>
            ) : (
              <p className="text-[11px] uppercase tracking-[0.25em] text-zinc-600">That&apos;s also you — mirrored.</p>
            )}
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <div className="phantom-glow phantom-grid relative min-h-screen">
      <div className="pointer-events-none absolute inset-0 bg-noise opacity-25" />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-10">
        <header className="mb-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-phantom-cyan/85">Phantom lattice</p>
          <h1 className="mt-3 text-3xl font-semibold text-white">Citadel dossier</h1>
          <p className="mt-4 text-xs text-zinc-500">
            Signing in unveils reciprocal optics (friend relays, cloaked statuses). Unsigned viewers see the public sheath
            only.
          </p>
        </header>
        <ProfileCard
          isSelf={false}
          presenceLabel={privacy.showOnlineStatus ? "Presence broadcast allowed" : "Presence withheld"}
          profile={{
            id: target.id,
            username: target.username,
            displayName: target.displayName,
            avatarUrl: target.avatarUrl,
            role: String(target.role),
            bio: target.bio,
            customStatus: target.customStatus,
            presenceStatus: String(target.presenceStatus),
            createdAtIso: target.createdAt.toISOString(),
            privacy,
          }}
        />
      </div>
    </div>
  );
}
