import type { ProfilePresence, UserAccountStatus, UserRole } from "@prisma/client";
import type { NotificationSettingsWire, PrivacySettingsWire, AudioSettingsWire } from "@/lib/user-settings";
import {
  mergeAudioSettings,
  mergeNotificationSettings,
  mergePrivacySettings,
} from "@/lib/user-settings";

/** Full user projection for Phase 8 /api/me responses (omit password hash). */
export type MeProjection = {
  id: string;
  username: string;
  displayName: string | null;
  email: string | null;
  role: string;
  avatarUrl: string | null;
  bio: string | null;
  customStatus: string | null;
  status: string;
  presenceStatus: string;
  appearanceTheme: string;
  accentColor: string;
  reducedMotion: boolean;
  compactUi: boolean;
  notificationSettings: Required<NotificationSettingsWire>;
  privacySettings: Required<PrivacySettingsWire>;
  audioSettings: Required<AudioSettingsWire>;
  createdAt: string;
  updatedAt: string;
};

export function serializeMeProjection(u: {
  id: string;
  username: string;
  displayName: string | null;
  email: string | null;
  role: UserRole;
  avatarUrl: string | null;
  bio: string | null;
  customStatus: string | null;
  status: UserAccountStatus;
  presenceStatus: ProfilePresence;
  appearanceTheme: string;
  accentColor: string;
  reducedMotion: boolean;
  compactUi: boolean;
  notificationSettings: unknown;
  privacySettings: unknown;
  audioSettings: unknown;
  createdAt: Date;
  updatedAt: Date;
}): MeProjection {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    email: u.email,
    role: String(u.role),
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    customStatus: u.customStatus,
    status: String(u.status),
    presenceStatus: String(u.presenceStatus),
    appearanceTheme: u.appearanceTheme,
    accentColor: u.accentColor,
    reducedMotion: u.reducedMotion,
    compactUi: u.compactUi,
    notificationSettings: mergeNotificationSettings(u.notificationSettings as NotificationSettingsWire, {}),
    privacySettings: mergePrivacySettings(u.privacySettings as PrivacySettingsWire, {}),
    audioSettings: mergeAudioSettings(u.audioSettings as Record<string, unknown>, {}),
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
  };
}
