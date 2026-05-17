"use client";

import type { MeProjection } from "@/lib/me-serialize";

import { SettingsLayout } from "@/components/settings/SettingsLayout";
import { ProfileSettings } from "@/components/settings/ProfileSettings";
import { AccountSettings } from "@/components/settings/AccountSettings";
import { PrivacySettings } from "@/components/settings/PrivacySettings";
import { NotificationSettings } from "@/components/settings/NotificationSettings";
import { AppearanceSettings } from "@/components/settings/AppearanceSettings";
import { VoiceSettings } from "@/components/settings/VoiceSettings";
import { KeyboardShortcuts } from "@/components/settings/KeyboardShortcuts";

type SessionChip = {
  id: string;
  createdAt: string;
  userAgent: string | null;
  ipAddr: string | null;
};

export function SettingsClient({ user, sessions }: { user: MeProjection; sessions: SessionChip[] }) {
  return (
    <SettingsLayout>
      <div className="space-y-14">
        <ProfileSettings initial={user} />
        <AccountSettings initial={user} sessions={sessions} />
        <PrivacySettings initial={user} />
        <NotificationSettings initial={user} />
        <AppearanceSettings initial={user} />
        <VoiceSettings initial={user} />
        <KeyboardShortcuts />
      </div>
    </SettingsLayout>
  );
}
