const RE = /^\/api\/uploads\/([^/?#]+)/;

export function parseAvatarUploadId(avatarUrl: string | null | undefined): string | null {
  if (!avatarUrl) return null;
  const m = RE.exec(avatarUrl.trim());
  return m ? m[1]! : null;
}
