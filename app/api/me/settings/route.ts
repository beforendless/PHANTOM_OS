import { Prisma } from "@prisma/client";

import { errJson, okJson } from "@/lib/api-result";
import { normalizeEmail } from "@/lib/auth-ident";
import { getCurrentUser } from "@/lib/auth";
import {
  mergeAppearance,
  mergeAudioSettings,
  mergeNotificationSettings,
  mergePrivacySettings,
} from "@/lib/user-settings";
import { prisma } from "@/lib/prisma";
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

  const current = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      notificationSettings: true,
      privacySettings: true,
      audioSettings: true,
      appearanceTheme: true,
      accentColor: true,
      reducedMotion: true,
      compactUi: true,
    },
  });
  if (!current) return errJson("NOT_FOUND", "User missing", 404);

  const prismaData: Prisma.UserUpdateInput = {};

  if ("account" in body && body.account !== null && typeof body.account === "object") {
    const acc = body.account as Record<string, unknown>;
    if ("email" in acc) {
      if (acc.email === null) prismaData.email = null;
      else if (typeof acc.email === "string") {
        const normalized = normalizeEmail(acc.email);
        if (!normalized) {
          prismaData.email = null;
        } else {
          const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!EMAIL.test(normalized)) {
            return errJson("INVALID_EMAIL", "Invalid email address", 400);
          }
          prismaData.email = normalized;
        }
      } else {
        return errJson("INVALID_BODY", "Invalid email", 400);
      }
    }
  }

  try {
    if ("notifications" in body) {
      prismaData.notificationSettings = mergeNotificationSettings(
        current.notificationSettings as Parameters<typeof mergeNotificationSettings>[0],
        body.notifications,
      );
    }
    if ("privacy" in body) {
      prismaData.privacySettings = mergePrivacySettings(
        current.privacySettings as Parameters<typeof mergePrivacySettings>[0],
        body.privacy,
      );
    }
    if ("audio" in body) {
      prismaData.audioSettings = mergeAudioSettings(
        current.audioSettings as Parameters<typeof mergeAudioSettings>[0],
        body.audio,
      );
    }
    if ("appearance" in body) {
      Object.assign(
        prismaData,
        mergeAppearance(
          {
            appearanceTheme: current.appearanceTheme,
            accentColor: current.accentColor,
            reducedMotion: current.reducedMotion,
            compactUi: current.compactUi,
          },
          body.appearance,
        ),
      );
    }
  } catch (e) {
    const code = typeof (e as { code?: unknown }).code === "string" ? (e as { code: string }).code : "INVALID";
    const status = typeof (e as { status?: unknown }).status === "number" ? (e as { status: number }).status : 400;
    const message = e instanceof Error ? e.message : "Bad request";
    return errJson(code, message, status);
  }

  if (!Object.keys(prismaData).length) {
    return errJson("INVALID_BODY", "No valid sections", 400);
  }

  let updated;
  try {
    updated = await prisma.user.update({
      where: { id: user.id },
      data: prismaData,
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
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return errJson("TAKEN", "Email already registered", 409);
    }
    return errJson("INTERNAL", "Could not save settings", 500);
  }

  return okJson({ user: serializeMeProjection(updated) });
}
