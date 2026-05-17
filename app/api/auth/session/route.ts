import { errJson, okJson } from "@/lib/api-result";
import { getCurrentUser } from "@/lib/auth";
import type { PrivacySettingsWire, NotificationSettingsWire } from "@/lib/user-settings";
import {
  mergeAudioSettings,
  mergeNotificationSettings,
  mergePrivacySettings,
} from "@/lib/user-settings";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return errJson("UNAUTHORIZED", "Not signed in", 401);

  return okJson({
    id: user.id,
    username: user.username,
    displayName: user.displayName ?? null,
    role: user.role,
    email: user.email,
    avatarUrl: user.avatarUrl ?? null,
    bio: user.bio ?? null,
    customStatus: user.customStatus ?? null,
    presenceStatus: user.presenceStatus,
    status: user.status,
    accentColor: user.accentColor,
    appearanceTheme: user.appearanceTheme,
    reducedMotion: user.reducedMotion,
    compactUi: user.compactUi,
    notificationSettings: mergeNotificationSettings(
      user.notificationSettings as NotificationSettingsWire | null | undefined,
      {},
    ),
    privacySettings: mergePrivacySettings(user.privacySettings as PrivacySettingsWire | null | undefined, {}),
    audioSettings: mergeAudioSettings(user.audioSettings as Record<string, unknown> | null | undefined, {}),
    createdAt: user.createdAt.toISOString(),
  });
}
