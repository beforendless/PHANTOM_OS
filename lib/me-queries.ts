/** Shared Prisma select for Phase 8 /me surfaces (no password hash). */
export const ME_PUBLIC_SELECT = {
  id: true,
  username: true,
  displayName: true,
  email: true,
  role: true,
  avatarUrl: true,
  bio: true,
  customStatus: true,
  status: true,
  presenceStatus: true,
  appearanceTheme: true,
  accentColor: true,
  reducedMotion: true,
  compactUi: true,
  notificationSettings: true,
  privacySettings: true,
  audioSettings: true,
  createdAt: true,
  updatedAt: true,
} as const;