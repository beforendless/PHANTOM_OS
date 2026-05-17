import { ProfileCard } from "@/components/profile/ProfileCard";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { AppShell } from "@/components/shell/AppShell";
import { requireUser } from "@/lib/auth";
import { displayHandle } from "@/lib/me-display";
import type { PrivacySettingsWire } from "@/lib/user-settings";

import { loadMeWithSessions } from "@/lib/me-load";

export default async function ProfilePage() {
  const sessionUser = await requireUser();
  const { user } = await loadMeWithSessions(sessionUser.id);

  return (
    <AppShell
      username={user.username}
      displayName={displayHandle({ displayName: user.displayName, username: user.username })}
      role={sessionUser.role}
      email={user.email}
      userId={user.id}
      avatarUrl={user.avatarUrl}
      accentColor={user.accentColor}
      reducedMotion={user.reducedMotion}
      compactUi={user.compactUi}
      customStatus={user.customStatus}
    >
      <div className="mx-auto max-w-5xl pb-24">
        <ProfileHeader
          profile={{
            username: user.username,
            displayName: user.displayName,
            avatarUrl: user.avatarUrl,
            presenceStatus: user.presenceStatus,
          }}
        />

        <div className="mt-8 space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-phantom-cyan/80">Portrait lattice</p>
          <ProfileCard
            isSelf
            profile={{
              id: user.id,
              username: user.username,
              displayName: user.displayName,
              avatarUrl: user.avatarUrl,
              role: user.role,
              bio: user.bio,
              customStatus: user.customStatus,
              presenceStatus: user.presenceStatus,
              createdAtIso: user.createdAt,
              privacy: user.privacySettings as PrivacySettingsWire,
            }}
            presenceLabel="Live pulse streams through activity mesh"
          />
        </div>
      </div>
    </AppShell>
  );
}
