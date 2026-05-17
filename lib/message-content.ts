const MAX_LEN = 4000;

export function sanitizeMessageContent(
  raw: string,
  opts?: { allowEmpty?: boolean },
): { ok: true; value: string } | { ok: false; code: string; message: string } {
  const trimmed = raw.trim();
  if (!trimmed && !opts?.allowEmpty) {
    return { ok: false, code: "EMPTY", message: "Message cannot be empty" };
  }
  if (!trimmed && opts?.allowEmpty) {
    return { ok: true, value: "" };
  }
  const stripped = trimmed.replace(/[<>]/g, "");
  if (stripped.length > MAX_LEN) {
    return { ok: false, code: "TOO_LONG", message: `Max length is ${MAX_LEN} characters` };
  }
  return { ok: true, value: stripped };
}

const MAX_EMOJI = 32;

export function normalizeReactionEmoji(raw: string): { ok: true; value: string } | { ok: false; code: string; message: string } {
  const t = raw.trim();
  if (!t || t.length > MAX_EMOJI) {
    return { ok: false, code: "INVALID_EMOJI", message: "Invalid reaction" };
  }
  if (/[<>]/.test(t)) {
    return { ok: false, code: "INVALID_EMOJI", message: "Invalid reaction" };
  }
  return { ok: true, value: t };
}
