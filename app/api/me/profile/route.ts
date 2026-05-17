import { errJson, okJson } from "@/lib/api-result";
import { getCurrentUser } from "@/lib/auth";
import { stripControls, sanitizeCustomStatus, sanitizeDisplayName } from "@/lib/me-text";
import { prisma } from "@/lib/prisma";
import { coerceProfilePresence } from "@/lib/user-settings";
import { serializeMeProjection } from "@/lib/me-serialize";

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return errJson("UNAUTHORIZED", "Authentication required", 401);

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return errJson("INVALID_BODY", "Invalid JSON", 400);
  }

  const data: {
    displayName?: string | null;
    bio?: string | null;
    customStatus?: string | null;
    presenceStatus?: "ONLINE" | "IDLE" | "DND" | "INVISIBLE";
  } = {};

  if ("displayName" in body) {
    const v = sanitizeDisplayName(body.displayName);
    if (v === undefined) return errJson("INVALID_FIELD", "Invalid display name", 400);
    data.displayName = v;
  }

  if ("bio" in body) {
    if (body.bio === null) {
      data.bio = null;
    } else if (typeof body.bio === "string") {
      data.bio = stripControls(body.bio).trim().slice(0, 512) || null;
    } else return errJson("INVALID_FIELD", "Invalid bio", 400);
  }

  if ("customStatus" in body) {
    const v = sanitizeCustomStatus(body.customStatus);
    if (v === undefined) return errJson("INVALID_FIELD", "Invalid custom status", 400);
    data.customStatus = v;
  }

  if ("status" in body) {
    const ps = coerceProfilePresence(body.status);
    if (!ps) return errJson("INVALID_FIELD", "Invalid status", 400);
    data.presenceStatus = ps;
  }

  if (!Object.keys(data).length) {
    return errJson("INVALID_BODY", "No valid fields", 400);
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data,
    select: {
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
    },
  });

  return okJson({ user: serializeMeProjection(updated) });
}
