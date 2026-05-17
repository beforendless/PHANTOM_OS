const CTRL = /[\x00-\x08\x0b\x0c\x0e-\x1f]/g;

export function stripControls(input: string) {
  return input.replace(CTRL, "");
}

export function sanitizeBio(raw: unknown, maxLen: number): string | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== "string") return undefined;
  const s = stripControls(raw).trim().slice(0, maxLen);
  return s;
}


/** undefined = omit, null = clear, string = value */
export function sanitizeCustomStatus(raw: unknown): string | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (typeof raw !== "string") return undefined;
  const s = stripControls(raw).trim().slice(0, 100);
  return s || null;
}

/** undefined = omit, null = clear, string = value */
export function sanitizeDisplayName(raw: unknown): string | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (typeof raw !== "string") return undefined;
  const s = stripControls(raw).trim().slice(0, 72);
  return s || null;
}
