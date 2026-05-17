export type PresenceStateWire = "ONLINE" | "IDLE" | "DND" | "OFFLINE";

const LABEL_MAX = 120;

export type PresenceWirePatch = {
  state?: PresenceStateWire;
  activityType?: string | null;
  activityLabel?: string | null;
  voiceSpeaking?: boolean;
  voiceChannelId?: string | null;
};

export function sanitizePresencePatch(input: unknown): PresenceWirePatch | null {
  if (typeof input !== "object" || input === null) return null;
  const src = input as Record<string, unknown>;
  const out: PresenceWirePatch = {};

  if ("state" in src) {
    if (typeof src.state !== "string") return null;
    if (src.state !== "ONLINE" && src.state !== "IDLE" && src.state !== "DND" && src.state !== "OFFLINE") {
      return null;
    }
    out.state = src.state as PresenceStateWire;
  }

  if ("activityType" in src) {
    if (typeof src.activityType !== "string" && src.activityType !== null) return null;
    out.activityType =
      typeof src.activityType === "string" ? src.activityType.trim().slice(0, 64) || null : null;
  }

  if ("activityLabel" in src) {
    if (typeof src.activityLabel !== "string" && src.activityLabel !== null) return null;
    const raw =
      typeof src.activityLabel === "string"
        ? src.activityLabel.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "")
        : "";
    out.activityLabel = raw.trim().slice(0, LABEL_MAX) || null;
  }

  if ("voiceSpeaking" in src) {
    if (typeof src.voiceSpeaking !== "boolean") return null;
    out.voiceSpeaking = src.voiceSpeaking;
  }

  if ("voiceChannelId" in src) {
    if (typeof src.voiceChannelId !== "string" && src.voiceChannelId !== null) return null;
    const v =
      typeof src.voiceChannelId === "string" ? src.voiceChannelId.trim().slice(0, 64) : null;
    out.voiceChannelId = v || null;
  }

  return Object.keys(out).length ? out : null;
}
