import { prisma } from "@/lib/prisma";
import type { PrivacySettingsWire } from "@/lib/user-settings";
import { mergePrivacySettings } from "@/lib/user-settings";
import { socketBroadcast } from "@/lib/socket-internal";

const miniActor = {
  select: {
    id: true,
    username: true,
    displayName: true,
    avatarUrl: true,
  },
} as const;

export async function friendshipPeerIds(userId: string): Promise<string[]> {
  const rows = await prisma.friendship.findMany({
    where: {
      status: "ACCEPTED",
      OR: [{ requesterId: userId }, { receiverId: userId }],
    },
    select: { requesterId: true, receiverId: true },
  });
  const out = new Set<string>();
  for (const r of rows) out.add(r.requesterId === userId ? r.receiverId : r.requesterId);
  return [...out];
}

export async function blockedBetween(aId: string, bId: string): Promise<boolean> {
  const row = await prisma.friendship.findFirst({
    where: {
      status: "BLOCKED",
      OR: [
        { requesterId: aId, receiverId: bId },
        { requesterId: bId, receiverId: aId },
      ],
    },
    select: { id: true },
  });
  return Boolean(row);
}

function assertFoundActive<T extends { status: string }>(u: T | null): asserts u is T & { status: "ACTIVE" } {
  if (!u || u.status !== "ACTIVE") {
    throw Object.assign(new Error("User not available"), { code: "NOT_FOUND", status: 404 });
  }
}

export async function notifySocketNewNotification(userId: string, payload: Record<string, unknown>) {
  await socketBroadcast({ room: `user:${userId}`, event: "notification:new", payload }).catch(() => undefined);
}

export async function notifySocketNotificationUpdated(userId: string, payload: Record<string, unknown>) {
  await socketBroadcast({ room: `user:${userId}`, event: "notification:updated", payload }).catch(() => undefined);
}

export async function notifyPresencePeers(userId: string, payload: Record<string, unknown>) {
  const peers = await friendshipPeerIds(userId);
  await Promise.all(
    peers.map((pid) =>
      socketBroadcast({
        room: `user:${pid}`,
        event: "presence:updated",
        payload: { userId, ...payload },
      }).catch(() => undefined),
    ),
  );
  await socketBroadcast({
    room: `user:${userId}`,
    event: "presence:updated",
    payload: { userId, ...payload },
  }).catch(() => undefined);
}

export function summarizeNotification(n: {
  id: string;
  userId: string;
  type: string;
  title: string | null;
  content: string | null;
  readAt: Date | null;
  actorId: string | null;
  targetId: string | null;
  channelId: string | null;
  messageId: string | null;
  createdAt: Date;
}) {
  return {
    id: n.id,
    userId: n.userId,
    type: n.type,
    title: n.title,
    content: n.content,
    readAt: n.readAt,
    actorId: n.actorId,
    targetId: n.targetId,
    channelId: n.channelId,
    messageId: n.messageId,
    createdAt: n.createdAt,
  };
}

export async function sendFriendRequest(requesterId: string, receiverId: string) {
  if (requesterId === receiverId) {
    throw Object.assign(new Error("Cannot add yourself"), { code: "SELF", status: 400 });
  }

  const target = await prisma.user.findUnique({
    where: { id: receiverId },
    select: {
      id: true,
      username: true,
      displayName: true,
      status: true,
      privacySettings: true,
    },
  });
  assertFoundActive(target);

  const targetPrivacy = mergePrivacySettings(target.privacySettings as PrivacySettingsWire | null | undefined, {});
  if (targetPrivacy.friendRequestsFrom === "nobody") {
    throw Object.assign(new Error("This user is not accepting friend requests"), {
      code: "PRIVACY",
      status: 403,
    });
  }

  const requester = await prisma.user.findUnique({
    where: { id: requesterId },
    select: { id: true, username: true, displayName: true, avatarUrl: true, status: true },
  });
  assertFoundActive(requester);

  if (await blockedBetween(requesterId, receiverId)) {
    throw Object.assign(new Error("Blocked"), { code: "BLOCKED", status: 403 });
  }

  const accepted = await prisma.friendship.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { requesterId: requesterId, receiverId },
        { requesterId: receiverId, receiverId: requesterId },
      ],
    },
    select: { id: true },
  });
  if (accepted) {
    throw Object.assign(new Error("Already friends"), { code: "ALREADY_FRIENDS", status: 409 });
  }

  const inversePending = await prisma.friendship.findUnique({
    where: { requesterId_receiverId: { requesterId: receiverId, receiverId: requesterId } },
    select: { id: true, status: true },
  });
  if (inversePending?.status === "PENDING") {
    throw Object.assign(new Error("You already have an incoming request from this user"), {
      code: "INVERSE_PENDING",
      status: 409,
    });
  }

  let row = await prisma.friendship.findUnique({
    where: { requesterId_receiverId: { requesterId, receiverId } },
  });

  if (row?.status === "PENDING") {
    throw Object.assign(new Error("Request already sent"), { code: "DUPLICATE", status: 409 });
  }

  if (row?.status === "BLOCKED") {
    throw Object.assign(new Error("Cannot send friend request"), { code: "BLOCKED", status: 403 });
  }

  if (row?.status === "DECLINED") {
    row = await prisma.friendship.update({
      where: { id: row.id },
      data: { status: "PENDING" },
    });
  } else if (!row) {
    row = await prisma.friendship.create({
      data: {
        requesterId,
        receiverId,
        status: "PENDING",
      },
    });
  }

  const actorPublic = await prisma.user.findUnique({
    where: { id: requesterId },
    select: miniActor.select,
  });
  if (!actorPublic) {
    throw Object.assign(new Error("User missing"), { code: "INTERNAL", status: 500 });
  }

  const notification = await prisma.notification.create({
    data: {
      userId: receiverId,
      type: "FRIEND_REQUEST",
      title: "Incoming link",
      content: `${actorPublic.displayName ?? actorPublic.username} requested contact access`,
      actorId: requesterId,
      targetId: row.id,
    },
  });

  await notifySocketNewNotification(receiverId, {
    notification: summarizeNotification(notification),
  });

  await socketBroadcast({
    room: `user:${receiverId}`,
    event: "friend:requested",
    payload: {
      friendship: { id: row.id, status: row.status, requesterId: row.requesterId, receiverId: row.receiverId },
      actor: actorPublic,
    },
  }).catch(() => undefined);

  return { friendshipId: row.id };
}

export async function acceptFriendship(userId: string, friendshipId: string) {
  const row = await prisma.friendship.findUnique({
    where: { id: friendshipId },
    include: { requester: { select: miniActor.select } },
  });
  if (!row || row.receiverId !== userId || row.status !== "PENDING") {
    throw Object.assign(new Error("Invalid request"), { code: "INVALID", status: 400 });
  }

  const updated = await prisma.friendship.update({
    where: { id: friendshipId },
    data: { status: "ACCEPTED" },
  });

  const accepter = await prisma.user.findUnique({
    where: { id: userId },
    select: miniActor.select,
  });
  if (!accepter) {
    throw Object.assign(new Error("User missing"), { code: "INTERNAL", status: 500 });
  }

  const notificationAccept = await prisma.notification.create({
    data: {
      userId: row.requesterId,
      type: "FRIEND_ACCEPTED",
      title: "Request accepted",
      content: `${accepter.displayName ?? accepter.username} accepted your request`,
      actorId: userId,
      targetId: friendshipId,
    },
  });

  await notifySocketNewNotification(row.requesterId, {
    notification: summarizeNotification(notificationAccept),
  });

  await socketBroadcast({
    room: `user:${row.requesterId}`,
    event: "friend:accepted",
    payload: { friendship: updated, peer: accepter },
  }).catch(() => undefined);

  await socketBroadcast({
    room: `user:${row.receiverId}`,
    event: "friend:accepted",
    payload: { friendship: updated, peer: row.requester },
  }).catch(() => undefined);

  return updated;
}

export async function declineFriendship(userId: string, friendshipId: string) {
  const row = await prisma.friendship.findUnique({ where: { id: friendshipId } });
  if (!row || row.receiverId !== userId || row.status !== "PENDING") {
    throw Object.assign(new Error("Invalid request"), { code: "INVALID", status: 400 });
  }
  return prisma.friendship.update({
    where: { id: friendshipId },
    data: { status: "DECLINED" },
  });
}

export async function removeAcceptedFriend(me: string, otherUserId: string) {
  const row = await prisma.friendship.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { requesterId: me, receiverId: otherUserId },
        { requesterId: otherUserId, receiverId: me },
      ],
    },
  });
  if (!row) {
    throw Object.assign(new Error("Friendship missing"), { code: "NOT_FOUND", status: 404 });
  }
  await prisma.friendship.delete({ where: { id: row.id } });
}

export async function blockUser(blockerId: string, blockedId: string) {
  if (blockerId === blockedId) {
    throw Object.assign(new Error("Cannot block yourself"), { code: "SELF", status: 400 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.friendship.deleteMany({
      where: {
        status: { in: ["ACCEPTED", "PENDING", "DECLINED"] },
        OR: [
          { requesterId: blockerId, receiverId: blockedId },
          { requesterId: blockedId, receiverId: blockerId },
        ],
      },
    });

    await tx.friendship.upsert({
      where: {
        requesterId_receiverId: { requesterId: blockerId, receiverId: blockedId },
      },
      create: {
        requesterId: blockerId,
        receiverId: blockedId,
        status: "BLOCKED",
      },
      update: { status: "BLOCKED" },
    });
  });
}

export async function listFriends(userId: string) {
  const rows = await prisma.friendship.findMany({
    where: {
      status: "ACCEPTED",
      OR: [{ requesterId: userId }, { receiverId: userId }],
    },
    include: {
      requester: { select: miniActor.select },
      receiver: { select: miniActor.select },
    },
    orderBy: { updatedAt: "desc" },
  });
  return rows.map((f) => {
    const peer = f.requesterId === userId ? f.receiver : f.requester;
    return {
      friendshipId: f.id,
      peer,
      connectedAt: f.updatedAt,
    };
  });
}

export async function listIncomingRequests(userId: string) {
  const rows = await prisma.friendship.findMany({
    where: { receiverId: userId, status: "PENDING" },
    include: {
      requester: { select: miniActor.select },
    },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({
    id: r.id,
    requester: r.requester,
    createdAt: r.createdAt,
  }));
}

export async function listOutgoingRequests(userId: string) {
  const rows = await prisma.friendship.findMany({
    where: { requesterId: userId, status: "PENDING" },
    include: {
      receiver: { select: miniActor.select },
    },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({
    id: r.id,
    receiver: r.receiver,
    createdAt: r.createdAt,
  }));
}
