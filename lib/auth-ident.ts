const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,63}$/;
const LOGIN_MAX = 255;

/** Normalize signup username — lowercase alphanumeric + separators. */
export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidSignupUsername(candidate: string): boolean {
  return USERNAME_RE.test(candidate);
}

export function normalizeEmail(raw: string | undefined | null): string | undefined {
  if (!raw?.trim()) return undefined;
  return raw.trim().toLowerCase().slice(0, LOGIN_MAX);
}

/** Login field: trimmed handle (username or raw email-ish string). */
export function normalizeLoginIdentifier(raw: string): string {
  return raw.trim().toLowerCase().slice(0, LOGIN_MAX);
}
