import { ChatAccessError, requireChannelMember, requireMessageAccess } from "@/lib/chat-access";
import { canModerate, canModerateVault } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import type { PrivacySettingsWire } from "@/lib/user-settings";
import { mergePrivacySettings } from "@/lib/user-settings";

export async function fetchUploadScoped(id: string) {
  return prisma.upload.findUnique({
    where: { id },
    include: {
      channel: { select: { id: true, spaceId: true } },
      message: { select: { id: true } },
    },
  });
}

/** Staged uploads: owner only. Linked: any channel reader. Revoked: platform staff only. */
export async function authorizeUploadDownload(userId: string, uploadId: string) {
  const upload = await fetchUploadScoped(uploadId);
  if (!upload) {
    throw new ChatAccessError("Not found", "NOT_FOUND", 404);
  }
  if (upload.accessRevoked) {
    const platform = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!platform || (platform.role !== "OWNER" && platform.role !== "ADMIN")) {
      throw new ChatAccessError("Access revoked", "FORBIDDEN", 403);
    }
    return upload;
  }
  if (upload.uploadedById === userId) {
    await requireChannelMember(userId, upload.channelId);
    return upload;
  }
  if (upload.messageId) {
    await requireMessageAccess(userId, upload.messageId);
    return upload;
  }

  /** Profile avatars: staged upload referenced by avatarUrl visibility rules */
  const canon = `/api/uploads/${upload.id}`;
  const avatarOwner = await prisma.user.findFirst({
    where: { avatarUrl: canon },
    select: { id: true, privacySettings: true },
  });
  if (avatarOwner && !upload.messageId) {
    const prefs = mergePrivacySettings(
      avatarOwner.privacySettings as PrivacySettingsWire | null | undefined,
      {},
    );
    if (prefs.avatarVisibility === "everyone") {
      return upload;
    }
    if (prefs.avatarVisibility === "friends_only") {
      const ok =
        avatarOwner.id === userId ||
        !!(await prisma.friendship.findFirst({
          where: {
            status: "ACCEPTED",
            OR: [
              { requesterId: userId, receiverId: avatarOwner.id },
              { requesterId: avatarOwner.id, receiverId: userId },
            ],
          },
          select: { id: true },
        }));
      if (ok) {
        return upload;
      }
    }
  }

  throw new ChatAccessError("Forbidden", "FORBIDDEN", 403);
}

export async function authorizeUploadDelete(actorId: string, uploadId: string) {
  const upload = await fetchUploadScoped(uploadId);
  if (!upload) {
    throw new ChatAccessError("Not found", "NOT_FOUND", 404);
  }
  const actor = await prisma.user.findUnique({
    where: { id: actorId },
    select: { role: true },
  });
  if (actor && canModerate(actor.role)) return upload;
  if (upload.uploadedById === actorId) {
    await requireChannelMember(actorId, upload.channelId);
    return upload;
  }
  await requireChannelMember(actorId, upload.channelId);
  const mem = await prisma.spaceMember.findUnique({
    where: { spaceId_userId: { spaceId: upload.channel.spaceId, userId: actorId } },
  });
  if (mem && canModerateVault(mem.role)) return upload;

  throw new ChatAccessError("Forbidden", "FORBIDDEN", 403);
}
