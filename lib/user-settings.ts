import type { ProfilePresence } from "@prisma/client";

export type NotificationSettingsWire = {
  friendRequests?: boolean;
  mentions?: boolean;
  messages?: boolean;
  adminAlerts?: boolean;
  sounds?: boolean;
};

export type PrivacySettingsWire = {
  friendRequestsFrom?: "everyone" | "nobody";
  showOnlineStatus?: boolean;
  showActivityStatus?: boolean;
  allowDirectMessages?: boolean;
  avatarVisibility?: "everyone" | "friends_only";
};

export type AudioSettingsWire = {
  inputDeviceId?: string | null;
  inputSensitivity?: number;
  defaultMuted?: boolean;
  defaultDeafened?: boolean;
  noiseSuppression?: boolean;
};

const defaultNotifications: Required<NotificationSettingsWire> = {
  friendRequests: true,
  mentions: true,
  messages: true,
  adminAlerts: true,
  sounds: true,
};

const defaultPrivacy: Required<PrivacySettingsWire> = {
  friendRequestsFrom: "everyone",
  showOnlineStatus: true,
  showActivityStatus: true,
  allowDirectMessages: true,
  avatarVisibility: "everyone",
};

const defaultAudio: Required<Omit<AudioSettingsWire, "inputDeviceId">> & {
  inputDeviceId: string | null;
} = {
  inputDeviceId: null,
  inputSensitivity: 65,
  defaultMuted: false,
  defaultDeafened: false,
  noiseSuppression: true,
};

export type MeAppearancePatch = {
  appearanceTheme?: "dark";
  accentColor?: string;
  reducedMotion?: boolean;
  compactUi?: boolean;
};

const ACCENTS = new Set(["violet", "cyan", "signal"]);

export function coerceAccent(raw: unknown): string | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== "string") return undefined;
  const v = raw.trim().toLowerCase();
  return ACCENTS.has(v) ? v : undefined;
}

function isBool(v: unknown): v is boolean {
  return typeof v === "boolean";
}

export function mergeNotificationSettings(
  current: NotificationSettingsWire | null | undefined,
  patch: unknown,
): Required<NotificationSettingsWire> {
  const prev = {
    ...defaultNotifications,
    ...(typeof current === "object" && current ? current : {}),
  };
  if (typeof patch !== "object" || patch === null) return prev;
  const p = patch as Record<string, unknown>;
  return {
    friendRequests: isBool(p.friendRequests) ? p.friendRequests : prev.friendRequests,
    mentions: isBool(p.mentions) ? p.mentions : prev.mentions,
    messages: isBool(p.messages) ? p.messages : prev.messages,
    adminAlerts: isBool(p.adminAlerts) ? p.adminAlerts : prev.adminAlerts,
    sounds: isBool(p.sounds) ? p.sounds : prev.sounds,
  };
}

export function mergePrivacySettings(
  current: PrivacySettingsWire | null | undefined,
  patch: unknown,
): Required<PrivacySettingsWire> {
  const prev = {
    ...defaultPrivacy,
    ...(typeof current === "object" && current ? current : {}),
  };
  if (typeof patch !== "object" || patch === null) return prev;
  const p = patch as Record<string, unknown>;

  let friendRequestsFrom = prev.friendRequestsFrom;
  if (p.friendRequestsFrom === "everyone" || p.friendRequestsFrom === "nobody") {
    friendRequestsFrom = p.friendRequestsFrom;
  }

  let avatarVisibility = prev.avatarVisibility;
  if (p.avatarVisibility === "everyone" || p.avatarVisibility === "friends_only") {
    avatarVisibility = p.avatarVisibility;
  }

  return {
    friendRequestsFrom,
    avatarVisibility,
    showOnlineStatus: isBool(p.showOnlineStatus) ? p.showOnlineStatus : prev.showOnlineStatus,
    showActivityStatus: isBool(p.showActivityStatus) ? p.showActivityStatus : prev.showActivityStatus,
    allowDirectMessages: isBool(p.allowDirectMessages) ? p.allowDirectMessages : prev.allowDirectMessages,
  };
}

export function mergeAudioSettings(
  current: AudioSettingsWire | null | undefined,
  patch: unknown,
): Required<AudioSettingsWire> {
  const prev = {
    ...defaultAudio,
    ...(typeof current === "object" && current ? current : {}),
  };
  if (typeof patch !== "object" || patch === null) return prev;
  const p = patch as Record<string, unknown>;

  let inputDeviceId = prev.inputDeviceId;
  if ("inputDeviceId" in p) {
    if (p.inputDeviceId === null) inputDeviceId = null;
    else if (typeof p.inputDeviceId === "string") {
      const s = p.inputDeviceId.trim().slice(0, 256);
      inputDeviceId = s || null;
    }
  }

  let inputSensitivity = prev.inputSensitivity;
  if (typeof p.inputSensitivity === "number" && Number.isFinite(p.inputSensitivity)) {
    inputSensitivity = Math.min(100, Math.max(0, Math.round(p.inputSensitivity)));
  }

  return {
    inputDeviceId,
    inputSensitivity,
    defaultMuted: isBool(p.defaultMuted) ? p.defaultMuted : prev.defaultMuted,
    defaultDeafened: isBool(p.defaultDeafened) ? p.defaultDeafened : prev.defaultDeafened,
    noiseSuppression: isBool(p.noiseSuppression) ? p.noiseSuppression : prev.noiseSuppression,
  };
}

export function coerceProfilePresence(raw: unknown): ProfilePresence | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== "string") return undefined;
  const v = raw.trim().toUpperCase();
  if (v === "ONLINE" || v === "IDLE" || v === "DND" || v === "INVISIBLE") return v as ProfilePresence;
  return undefined;
}

export function mergeAppearance(
  current: {
    appearanceTheme: string;
    accentColor: string;
    reducedMotion: boolean;
    compactUi: boolean;
  },
  patch: unknown,
): Partial<Pick<typeof current, "appearanceTheme" | "accentColor" | "reducedMotion" | "compactUi">> {
  if (typeof patch !== "object" || patch === null) {
    return {};
  }

  let appearanceTheme = current.appearanceTheme;
  let accentColor = current.accentColor;
  let reducedMotion = current.reducedMotion;
  let compactUi = current.compactUi;

  const p = patch as MeAppearancePatch;

  if (p.appearanceTheme !== undefined) {
    if (p.appearanceTheme !== "dark") {
      throw Object.assign(new Error("Only dark theme is supported"), {
        code: "INVALID_THEME",
        status: 400,
      });
    }
    appearanceTheme = "dark";
  }

  const acc = coerceAccent(p.accentColor);
  if (p.accentColor !== undefined && acc === undefined) {
    throw Object.assign(new Error("Invalid accent"), { code: "INVALID_ACCENT", status: 400 });
  }
  if (acc !== undefined) accentColor = acc;

  if (isBool(p.reducedMotion)) reducedMotion = p.reducedMotion;
  if (isBool(p.compactUi)) compactUi = p.compactUi;

  const out: Partial<
    Pick<typeof current, "appearanceTheme" | "accentColor" | "reducedMotion" | "compactUi">
  > = {};
  if (appearanceTheme !== current.appearanceTheme) out.appearanceTheme = appearanceTheme;
  if (accentColor !== current.accentColor) out.accentColor = accentColor;
  if (reducedMotion !== current.reducedMotion) out.reducedMotion = reducedMotion;
  if (compactUi !== current.compactUi) out.compactUi = compactUi;
  return out;
}
