import type { Server as IOServer } from "socket.io";

import type { Prisma } from "@prisma/client";

import type { ChatMessage } from "@/lib/chat-types";
import {
  ChatAccessError,
  requireChannelMember,
  requireMessageAccess,
} from "@/lib/chat-access";
import { canPinInSpace } from "@/lib/permissions";
import { normalizeReactionEmoji, sanitizeMessageContent } from "@/lib/message-content";
import {
  notifySocketNewNotification,
  summarizeNotification,
} from "@/lib/friendship-service";
import { prisma } from "@/lib/prisma";

const messageInclude = {
  author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
  reactions: {
    include: { user: { select: { id: true, username: true, displayName: true } } },
  },
  uploads: {
    orderBy: { createdAt: "asc" as const },
    select: { id: true, originalName: true, mimeType: true, size: true },
  },
  replyTo: {
    select: {
      id: true,
      content: true,
      authorId: true,
      author: { select: { username: true, displayName: true } },
    },
  },
} as const;

export type MessagePayload = Prisma.MessageGetPayload<{ include: typeof messageInclude }>;

/** Prisma `uploads` → client `attachments` for REST + sockets. */
export function serializeChatMessagePayload(m: MessagePayload): ChatMessage {
  const { uploads, ...rest } = m;
  return {
    ...(rest as unknown as Omit<ChatMessage, "attachments">),
    attachments: uploads.map((u) => ({
      id: u.id,
      originalName: u.originalName,
      mimeType: u.mimeType,
      size: u.size,
    })),
  } as ChatMessage;
}

export async function fetchRecentMessages(channelId: string, take = 50) {
  const rows = await prisma.message.findMany({
    where: { channelId },
    orderBy: { createdAt: "desc" },
    take,
    include: messageInclude,
  });
  return rows.reverse().map((row) => serializeChatMessagePayload(row));
}

export async function createChatMessage(input: {
  channelId: string;
  spaceId: string;
  authorId: string;
  content: string;
  replyToId?: string | null;
  uploadIds?: string[];
}) {
  const trimmedIds = [...new Set(input.uploadIds?.filter(Boolean) ?? [])].slice(0, 14);
  const hasAttachments = trimmedIds.length > 0;

  const sanitized = sanitizeMessageContent(input.content ?? "", {
    allowEmpty: hasAttachments,
  });
  if (!sanitized.ok) {
    throw Object.assign(new Error(sanitized.message), { code: sanitized.code, status: 400 });
  }

  if (input.replyToId) {
    const parent = await prisma.message.findFirst({
      where: { id: input.replyToId, channelId: input.channelId },
      select: { id: true },
    });
    if (!parent) {
      throw Object.assign(new Error("Invalid reply target"), { code: "INVALID_REPLY", status: 400 });
    }
  }

  const { message } = await prisma.$transaction(async (tx) => {
    const msg = await tx.message.create({
      data: {
        channelId: input.channelId,
        authorId: input.authorId,
        content: sanitized.value,
        replyToId: input.replyToId ?? undefined,
      },
      include: messageInclude,
    });

    if (trimmedIds.length) {
      const upd = await tx.upload.updateMany({
        where: {
          id: { in: trimmedIds },
          uploadedById: input.authorId,
          channelId: input.channelId,
          messageId: null,
        },
        data: { messageId: msg.id },
      });

      if (upd.count !== trimmedIds.length) {
        throw Object.assign(new Error("Attachments invalid or not owned"), {
          code: "INVALID_ATTACHMENTS",
          status: 400,
        });
      }
    }

    const filled = await tx.message.findUniqueOrThrow({
      where: { id: msg.id },
      include: messageInclude,
    });
    return { message: filled };
  });

  const members = await prisma.spaceMember.findMany({
    where: { spaceId: input.spaceId },
    select: { userId: true },
  });

  const notifyRows = members
    .filter((m) => m.userId !== input.authorId)
    .map((m) => ({
      userId: m.userId,
      channelId: input.channelId,
      messageId: message.id,
      type: "CHANNEL_UNREAD",
    }));

  if (notifyRows.length) {
    await prisma.notification.createMany({ data: notifyRows });
    const inbox = await prisma.notification.findMany({
      where: {
        messageId: message.id,
        type: "CHANNEL_UNREAD",
      },
      take: notifyRows.length + 4,
      orderBy: { createdAt: "desc" },
    });
    for (const note of inbox) {
      await notifySocketNewNotification(note.userId, { notification: summarizeNotification(note) });
    }
  }

  const unreadUserIds = notifyRows.map((n) => n.userId);

  return { message, unreadUserIds };
}

export async function toggleReaction(input: { messageId: string; userId: string; emoji: string }) {
  const norm = normalizeReactionEmoji(input.emoji);
  if (!norm.ok) {
    throw Object.assign(new Error(norm.message), { code: norm.code, status: 400 });
  }

  const { message } = await requireMessageAccess(input.userId, input.messageId);

  const existing = await prisma.reaction.findUnique({
    where: {
      messageId_userId_emoji: {
        messageId: input.messageId,
        userId: input.userId,
        emoji: norm.value,
      },
    },
  });

  if (existing) {
    await prisma.reaction.delete({ where: { id: existing.id } });
  } else {
    await prisma.reaction.create({
      data: {
        messageId: input.messageId,
        userId: input.userId,
        emoji: norm.value,
      },
    });
  }

  const reactions = await prisma.reaction.findMany({
    where: { messageId: input.messageId },
    include: { user: { select: { id: true, username: true, displayName: true } } },
  });

  return { channelId: message.channelId, messageId: input.messageId, reactions };
}

export async function setMessagePinned(input: { messageId: string; userId: string; pinned: boolean }) {
  const ctx = await requireMessageAccess(input.userId, input.messageId);

  if (!canPinInSpace(ctx.membership.role)) {
    throw Object.assign(new Error("Insufficient permissions"), {
      code: "FORBIDDEN",
      status: 403,
    });
  }

  await prisma.message.update({
    where: { id: input.messageId },
    data: { isPinned: input.pinned },
  });

  return {
    spaceId: ctx.spaceId,
    channelId: ctx.channelId,
    messageId: input.messageId,
    isPinned: input.pinned,
  };
}

export async function verifySocketChannelJoin(userId: string, channelId: string, spaceId: string) {
  const { spaceId: sid, membership } = await requireChannelMember(userId, channelId);
  if (sid !== spaceId) {
    throw new ChatAccessError("Channel does not belong to space", "FORBIDDEN", 403);
  }
  return { membership };
}

export function emitMessageNew(io: IOServer, channelId: string, message: MessagePayload) {
  io.to(`channel:${channelId}`).emit("message:new", { message: serializeChatMessagePayload(message) });
}

export function emitReactionUpdated(
  io: IOServer,
  channelId: string,
  data: { messageId: string; reactions: MessagePayload["reactions"] },
) {
  io.to(`channel:${channelId}`).emit("reaction:updated", data);
}

export function emitMessagePinned(
  io: IOServer,
  spaceId: string,
  channelId: string,
  data: { messageId: string; isPinned: boolean },
) {
  io.to(`channel:${channelId}`).emit("message:pinned", data);
  io.to(`space:${spaceId}`).emit("message:pinned", { ...data, channelId });
}

export function emitChannelUnread(io: IOServer, userId: string, payload: { channelId: string; messageId: string }) {
  io.to(`user:${userId}`).emit("channel:unread", payload);
}
