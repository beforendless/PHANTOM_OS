import { createServer, type IncomingMessage, type ServerResponse } from "http";
import { parse } from "cookie";

import type { Socket } from "socket.io";
import { Server } from "socket.io";

import {
  createChatMessage,
  emitChannelUnread,
  emitMessageNew,
  emitMessagePinned,
  emitReactionUpdated,
  setMessagePinned,
  toggleReaction,
  verifySocketChannelJoin,
} from "../lib/chat-actions";
import { ChatAccessError, requireVoiceChannelMember } from "../lib/chat-access";
import { SESSION_COOKIE } from "../lib/constants";
import {
  acceptFriendship,
  declineFriendship,
  notifyPresencePeers,
  notifySocketNotificationUpdated,
  sendFriendRequest,
} from "../lib/friendship-service";
import { findValidSession } from "../lib/session";
import type { PresenceStateWire } from "../lib/presence-sanitize";
import { sanitizePresencePatch } from "../lib/presence-sanitize";
import { prisma } from "../lib/prisma";

const port = Number(process.env.SOCKET_PORT ?? 3001);
const internalPort = Number(process.env.SOCKET_INTERNAL_PORT ?? 3002);
const internalSecret = process.env.INTERNAL_SOCKET_SECRET ?? "";

/** CORS / Socket.IO: один или несколько origin через запятую */
function socketCorsOrigins(): string | string[] {
  const raw =
    process.env.SOCKET_ORIGIN ??
    process.env.NEXT_PUBLIC_APP_URL ??
    "http://127.0.0.1:3000";
  const list = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (list.length === 0) return "http://127.0.0.1:3000";
  return list.length === 1 ? list[0]! : list;
}

type VoiceMember = {
  userId: string;
  displayName: string;
  muted: boolean;
  deafened: boolean;
  speaking: boolean;
};

const voiceRooms = new Map<string, Map<string, VoiceMember>>();

type PresenceBucket = {
  lastState: PresenceStateWire;
  activityType?: string | null;
  activityLabel?: string | null;
  voiceSpeaking?: boolean;
  voiceChannelId?: string | null;
};

const IDLE_MS = Math.max(Number(process.env.PRESENCE_IDLE_MS ?? "180000"), 30_000);
const presenceBuckets = new Map<string, PresenceBucket>();
const presenceIdleTimers = new Map<string, NodeJS.Timeout>();
const socketsPerUid = new Map<string, number>();

function clearPresenceIdle(userId: string) {
  const t = presenceIdleTimers.get(userId);
  if (t) clearTimeout(t);
  presenceIdleTimers.delete(userId);
}

function bumpPresenceIdle(userId: string) {
  if (presenceBuckets.get(userId)?.lastState !== "ONLINE") return;
  clearPresenceIdle(userId);
  presenceIdleTimers.set(
    userId,
    setTimeout(() => {
      presenceIdleTimers.delete(userId);
      const bucket = presenceBuckets.get(userId);
      if (!bucket || bucket.lastState !== "ONLINE") return;
      bucket.lastState = "IDLE";
      presenceBuckets.set(userId, bucket);
      void notifyPresencePeers(userId, {
        state: "IDLE",
        activityType: bucket.activityType ?? null,
        activityLabel: bucket.activityLabel ?? null,
        voiceSpeaking: Boolean(bucket.voiceSpeaking),
        voiceChannelId: bucket.voiceChannelId ?? null,
      });
    }, IDLE_MS),
  );
}

function snapshotBucket(bucket: PresenceBucket) {
  return {
    state: bucket.lastState,
    activityType: bucket.activityType ?? null,
    activityLabel: bucket.activityLabel ?? null,
    voiceSpeaking: Boolean(bucket.voiceSpeaking),
    voiceChannelId: bucket.voiceChannelId ?? null,
  };
}

function incrementSocketCount(userId: string) {
  socketsPerUid.set(userId, (socketsPerUid.get(userId) ?? 0) + 1);
}

function decrementSocketCount(userId: string): number {
  const prev = socketsPerUid.get(userId) ?? 0;
  const next = Math.max(0, prev - 1);
  if (!next) socketsPerUid.delete(userId);
  else socketsPerUid.set(userId, next);
  return next;
}

function bootstrapPresenceSession(socket: Socket, userId: string) {
  incrementSocketCount(userId);
  const prev = presenceBuckets.get(userId);
  const bucket: PresenceBucket =
    prev ?? ({
      lastState: "OFFLINE",
      voiceSpeaking: false,
    } as PresenceBucket);

  bucket.lastState = bucket.lastState === "OFFLINE" ? "ONLINE" : bucket.lastState;
  bucket.voiceSpeaking = Boolean(bucket.voiceSpeaking && socket.data.voiceChannelId);
  presenceBuckets.set(userId, bucket);
  void notifyPresencePeers(userId, snapshotBucket(bucket));
  clearPresenceIdle(userId);
  if (bucket.lastState === "ONLINE") bumpPresenceIdle(userId);
  socket.on(
    "presence:update",
    (payload: unknown) => {
      const patch = sanitizePresencePatch(payload);
      if (!patch) return;
      const current =
        presenceBuckets.get(userId) ??
        ({
          lastState: "ONLINE",
          voiceSpeaking: false,
        } as PresenceBucket);
      if (patch.state !== undefined) {
        current.lastState = patch.state;
        if (patch.state !== "ONLINE") clearPresenceIdle(userId);
        else bumpPresenceIdle(userId);
      } else if (current.lastState === "ONLINE") {
        bumpPresenceIdle(userId);
      }
      if (patch.activityType !== undefined) current.activityType = patch.activityType;
      if (patch.activityLabel !== undefined) current.activityLabel = patch.activityLabel;
      if (patch.voiceSpeaking !== undefined) current.voiceSpeaking = patch.voiceSpeaking;
      if (patch.voiceChannelId !== undefined) current.voiceChannelId = patch.voiceChannelId;
      presenceBuckets.set(userId, current);
      void notifyPresencePeers(userId, snapshotBucket(current));
    },
  );

  socket.on(
    "friend:request",
    async (payload: { receiverId?: unknown }) => {
      try {
        if (typeof payload?.receiverId !== "string") return;
        await sendFriendRequest(userId, payload.receiverId);
      } catch (e) {
        const code = typeof (e as { code?: unknown })?.code === "string" ? (e as { code: string }).code : "FAILED";
        const message = e instanceof Error ? e.message : "Friend request failed";
        socket.emit("social:error", { code, message });
      }
    },
  );

  socket.on(
    "friend:accept",
    async (payload: { friendshipId?: unknown }) => {
      try {
        if (typeof payload?.friendshipId !== "string") return;
        await acceptFriendship(userId, payload.friendshipId);
      } catch (e) {
        const code = typeof (e as { code?: unknown })?.code === "string" ? (e as { code: string }).code : "FAILED";
        const message = e instanceof Error ? e.message : "Accept failed";
        socket.emit("social:error", { code, message });
      }
    },
  );

  socket.on(
    "friend:decline",
    async (payload: { friendshipId?: unknown }) => {
      try {
        if (typeof payload?.friendshipId !== "string") return;
        await declineFriendship(userId, payload.friendshipId);
      } catch (e) {
        const code = typeof (e as { code?: unknown })?.code === "string" ? (e as { code: string }).code : "FAILED";
        const message = e instanceof Error ? e.message : "Decline failed";
        socket.emit("social:error", { code, message });
      }
    },
  );

  socket.on("notification:read", async (payload: { notificationId?: unknown }) => {
    if (typeof payload?.notificationId !== "string") return;
    await prisma.notification
      .updateMany({
        where: { id: payload.notificationId, userId },
        data: { readAt: new Date() },
      })
      .then(async (upd) => {
        if (!upd.count) return;
        const row = await prisma.notification.findUnique({ where: { id: payload.notificationId } }).catch(() => null);
        if (!row || row.userId !== userId) return;
        await notifySocketNotificationUpdated(userId, {
          notification: {
            id: row.id,
            readAt: row.readAt?.toISOString() ?? null,
          },
        });
      })
      .catch(() => undefined);
  });
}

async function finalizePresenceOffline(userId: string) {
  clearPresenceIdle(userId);
  presenceBuckets.delete(userId);
  await notifyPresencePeers(userId, {
    state: "OFFLINE",
    activityType: null,
    activityLabel: null,
    voiceSpeaking: false,
    voiceChannelId: null,
  });
}

function inVoiceRoom(channelId: string, uid: string): boolean {
  return voiceRooms.get(channelId)?.has(uid) ?? false;
}

async function leaveVoiceChannel(io: Server, socket: Socket, uid: string, channelId: string) {
  const members = voiceRooms.get(channelId);
  members?.delete(uid);
  if (members && members.size === 0) {
    voiceRooms.delete(channelId);
  }
  await prisma.voiceSession
    .updateMany({
      where: { userId: uid, channelId, leftAt: null },
      data: { leftAt: new Date() },
    })
    .catch(() => undefined);
  void socket.leave(`voice:${channelId}`);
  io.to(`voice:${channelId}`).emit("voice:user-left", { channelId, userId: uid });
  if (socket.data.voiceChannelId === channelId) {
    socket.data.voiceChannelId = undefined;
    socket.data.voiceSpaceId = undefined;
  }
  const bp = presenceBuckets.get(uid);
  if (bp?.voiceChannelId === channelId) {
    bp.voiceSpeaking = false;
    bp.voiceChannelId = null;
    if (bp.activityType === "IN_VOICE") bp.activityType = null;
    presenceBuckets.set(uid, bp);
    void notifyPresencePeers(uid, snapshotBucket(bp));
  }
}

function parseBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(c as Buffer));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function handleInternalBroadcast(
  req: IncomingMessage,
  res: ServerResponse,
  io: Server,
): Promise<void> {
  if (req.method !== "POST") {
    res.writeHead(405).end();
    return;
  }
  const secret = req.headers["x-internal-secret"];
  if (!internalSecret || secret !== internalSecret) {
    res.writeHead(401).end();
    return;
  }
  try {
    const raw = await parseBody(req);
    const body = JSON.parse(raw) as { room?: string; event?: string; payload?: unknown };
    if (!body.room || !body.event) {
      res.writeHead(400).end();
      return;
    }
    io.to(body.room).emit(body.event, body.payload);
    res.writeHead(204).end();
  } catch {
    res.writeHead(400).end();
  }
}

async function socketAuth(socket: Socket, next: (err?: Error) => void) {
  try {
    const rawCookie = socket.handshake.headers.cookie;
    if (!rawCookie) {
      next(new Error("unauthorized"));
      return;
    }
    const cookies = parse(rawCookie);
    const token = cookies[SESSION_COOKIE];
    if (!token) {
      next(new Error("unauthorized"));
      return;
    }
    const sess = await findValidSession(token);
    if (!sess) {
      next(new Error("unauthorized"));
      return;
    }
    socket.data.userId = sess.user.id;
    socket.data.displayName = sess.user.displayName;
    socket.data.username = sess.user.username;
    socket.data.role = sess.user.role;
    next();
  } catch {
    next(new Error("unauthorized"));
  }
}

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: { origin: socketCorsOrigins(), credentials: true },
  transports: ["websocket", "polling"],
  pingTimeout: 60_000,
  pingInterval: 25_000,
});

io.use((s, n) => void socketAuth(s, n));

io.on("connection", (socket) => {
  const userId = socket.data.userId as string;
  const displayName = socket.data.displayName as string;

  void socket.join(`user:${userId}`);

  bootstrapPresenceSession(socket, userId);
  const role = socket.data.role as string;
  if (role === "OWNER" || role === "ADMIN") {
    void socket.join("admin:panel");
  }

  socket.on("space:join", async (payload: { spaceId?: string }) => {
    try {
      if (!payload?.spaceId || typeof payload.spaceId !== "string") return;
      const sm = await prisma.spaceMember.findUnique({
        where: { spaceId_userId: { spaceId: payload.spaceId, userId } },
      });
      if (!sm) return;
      await socket.join(`space:${payload.spaceId}`);
    } catch {
      /* ignore */
    }
  });

  socket.on("channel:join", async (payload: { channelId?: string; spaceId?: string }) => {
    try {
      if (!payload?.channelId || !payload?.spaceId) return;
      await verifySocketChannelJoin(userId, payload.channelId, payload.spaceId);
      await socket.join(`channel:${payload.channelId}`);
    } catch {
      /* ignore */
    }
  });

  socket.on(
    "message:typing",
    (payload: { spaceId?: string; channelId?: string; isTyping?: boolean }) => {
      if (!payload?.spaceId || !payload?.channelId || typeof payload.isTyping !== "boolean") return;
          void verifySocketChannelJoin(userId, payload.channelId, payload.spaceId)
            .then(() => {
              socket.to(`channel:${payload.channelId}`).emit("message:typing", {
                spaceId: payload.spaceId,
                channelId: payload.channelId,
                userId,
                displayName,
                isTyping: payload.isTyping,
              });
            })
            .catch(() => undefined);
    },
  );

  socket.on(
    "message:send",
    async (payload: {
      spaceId?: string;
      channelId?: string;
      content?: string;
      replyToId?: string | null;
      uploadIds?: string[];
    }) => {
      try {
        if (!payload?.spaceId || !payload?.channelId) return;
        const contentRaw = typeof payload.content === "string" ? payload.content : "";
        const ids = Array.isArray(payload.uploadIds)
          ? payload.uploadIds.filter((x): x is string => typeof x === "string" && Boolean(x.trim())).slice(0, 14)
          : [];
        if (!contentRaw.trim() && ids.length === 0) return;
        await verifySocketChannelJoin(userId, payload.channelId, payload.spaceId);
        const { message, unreadUserIds } = await createChatMessage({
          channelId: payload.channelId,
          spaceId: payload.spaceId,
          authorId: userId,
          content: contentRaw,
          replyToId: payload.replyToId,
          uploadIds: ids,
        });
        emitMessageNew(io, payload.channelId, message);
        for (const uid of unreadUserIds) {
          emitChannelUnread(io, uid, { channelId: payload.channelId, messageId: message.id });
        }
      } catch (e) {
        socket.emit("message:error", {
          code: e instanceof ChatAccessError ? e.code : "SEND_FAILED",
          message: e instanceof Error ? e.message : "Send failed",
        });
      }
    },
  );

  socket.on(
    "reaction:toggle",
    async (payload: { messageId?: string; emoji?: string }) => {
      try {
        if (!payload?.messageId || typeof payload.emoji !== "string") return;
        const result = await toggleReaction({
          messageId: payload.messageId,
          userId,
          emoji: payload.emoji,
        });
        emitReactionUpdated(io, result.channelId, {
          messageId: result.messageId,
          reactions: result.reactions,
        });
      } catch (e) {
        socket.emit("reaction:error", {
          code: e instanceof ChatAccessError ? e.code : "REACTION_FAILED",
          message: e instanceof Error ? e.message : "Reaction failed",
        });
      }
    },
  );

  socket.on("message:pin", async (payload: { messageId?: string; pinned?: boolean }) => {
    try {
      if (!payload?.messageId || typeof payload.pinned !== "boolean") return;
      const out = await setMessagePinned({
        messageId: payload.messageId,
        userId,
        pinned: payload.pinned,
      });
      emitMessagePinned(io, out.spaceId, out.channelId, {
        messageId: out.messageId,
        isPinned: out.isPinned,
      });
    } catch (e) {
      socket.emit("pin:error", {
        code: e instanceof ChatAccessError ? e.code : "PIN_FAILED",
        message: e instanceof Error ? e.message : "Pin failed",
      });
    }
  });

  socket.on(
    "voice:join",
    async (payload: { spaceId?: string; channelId?: string; displayName?: string }) => {
      try {
        if (!payload?.spaceId || !payload?.channelId) return;
        await requireVoiceChannelMember(userId, payload.channelId, payload.spaceId);
        const prev = socket.data.voiceChannelId as string | undefined;
        if (prev && prev !== payload.channelId) {
          await leaveVoiceChannel(io, socket, userId, prev);
        }
        await prisma.voiceSession.updateMany({
          where: { userId, leftAt: null },
          data: { leftAt: new Date() },
        });
        await prisma.voiceSession.create({
          data: {
            userId,
            channelId: payload.channelId,
            muted: false,
            deafened: false,
          },
        });
        let members = voiceRooms.get(payload.channelId);
        if (!members) {
          members = new Map();
          voiceRooms.set(payload.channelId, members);
        }
        const label = typeof payload.displayName === "string" ? payload.displayName : displayName;
        const row: VoiceMember = {
          userId,
          displayName: label,
          muted: false,
          deafened: false,
          speaking: false,
        };
        members.set(userId, row);
        void socket.join(`voice:${payload.channelId}`);
        socket.data.voiceChannelId = payload.channelId;
        socket.data.voiceSpaceId = payload.spaceId;
        const users = [...members.values()];
        socket.emit("voice:users", { channelId: payload.channelId, users });
        socket.to(`voice:${payload.channelId}`).emit("voice:user-joined", {
          channelId: payload.channelId,
          user: { ...row },
        });
        const bucket =
          presenceBuckets.get(userId) ??
          ({
            lastState: "ONLINE",
            voiceSpeaking: false,
          } as PresenceBucket);
        bucket.activityType = "IN_VOICE";
        bucket.voiceChannelId = payload.channelId;
        presenceBuckets.set(userId, bucket);
        if (bucket.lastState === "ONLINE") bumpPresenceIdle(userId);
        void notifyPresencePeers(userId, snapshotBucket(bucket));
      } catch (e) {
        socket.emit("voice:error", {
          code: "VOICE_JOIN_FAILED",
          message: e instanceof Error ? e.message : "Voice join failed",
        });
      }
    },
  );

  socket.on("voice:leave", async (payload: { channelId?: string }) => {
    const ch = (typeof payload?.channelId === "string" ? payload.channelId : undefined) ?? (socket.data.voiceChannelId as string | undefined);
    if (!ch) return;
    await leaveVoiceChannel(io, socket, userId, ch);
  });

  socket.on(
    "voice:offer",
    (p: { channelId?: string; targetUserId?: string; sdp?: string; type?: RTCSdpType }) => {
      if (!p?.channelId || !p?.targetUserId || typeof p.sdp !== "string" || !p.type) return;
      if (p.targetUserId === userId) return;
      if (!inVoiceRoom(p.channelId, userId) || !inVoiceRoom(p.channelId, p.targetUserId)) return;
      io.to(`user:${p.targetUserId}`).emit("voice:offer", {
        fromUserId: userId,
        channelId: p.channelId,
        sdp: p.sdp,
        type: p.type,
      });
    },
  );

  socket.on(
    "voice:answer",
    (p: { channelId?: string; targetUserId?: string; sdp?: string; type?: RTCSdpType }) => {
      if (!p?.channelId || !p?.targetUserId || typeof p.sdp !== "string" || !p.type) return;
      if (p.targetUserId === userId) return;
      if (!inVoiceRoom(p.channelId, userId) || !inVoiceRoom(p.channelId, p.targetUserId)) return;
      io.to(`user:${p.targetUserId}`).emit("voice:answer", {
        fromUserId: userId,
        channelId: p.channelId,
        sdp: p.sdp,
        type: p.type,
      });
    },
  );

  socket.on(
    "voice:ice-candidate",
    (p: { channelId?: string; targetUserId?: string; candidate?: RTCIceCandidateInit }) => {
      if (!p?.channelId || !p?.targetUserId || !p.candidate) return;
      if (p.targetUserId === userId) return;
      if (!inVoiceRoom(p.channelId, userId) || !inVoiceRoom(p.channelId, p.targetUserId)) return;
      io.to(`user:${p.targetUserId}`).emit("voice:ice-candidate", {
        fromUserId: userId,
        channelId: p.channelId,
        candidate: p.candidate,
      });
    },
  );

  socket.on(
    "voice:state",
    async (p: { channelId?: string; muted?: boolean; deafened?: boolean }) => {
      if (!p?.channelId || typeof p.muted !== "boolean" || typeof p.deafened !== "boolean") return;
      if (socket.data.voiceChannelId !== p.channelId) return;
      if (!inVoiceRoom(p.channelId, userId)) return;
      const m = voiceRooms.get(p.channelId)?.get(userId);
      if (m) {
        m.muted = p.muted;
        m.deafened = p.deafened;
      }
      await prisma.voiceSession.updateMany({
        where: { userId, channelId: p.channelId, leftAt: null },
        data: { muted: p.muted, deafened: p.deafened },
      });
      socket.to(`voice:${p.channelId}`).emit("voice:state", {
        userId,
        channelId: p.channelId,
        muted: p.muted,
        deafened: p.deafened,
      });
    },
  );

  socket.on("voice:speaking", (p: { channelId?: string; speaking?: boolean }) => {
    if (!p?.channelId || typeof p.speaking !== "boolean") return;
    if (socket.data.voiceChannelId !== p.channelId) return;
    if (!inVoiceRoom(p.channelId, userId)) return;
    const m = voiceRooms.get(p.channelId)?.get(userId);
    if (m) m.speaking = p.speaking;
    socket.to(`voice:${p.channelId}`).emit("voice:speaking", {
      userId,
      channelId: p.channelId,
      speaking: p.speaking,
    });
    const bucket =
      presenceBuckets.get(userId) ??
      ({
        lastState: "ONLINE",
        voiceSpeaking: false,
      } as PresenceBucket);
    bucket.voiceSpeaking = p.speaking;
    bucket.voiceChannelId = p.channelId;
    presenceBuckets.set(userId, bucket);
    if (bucket.lastState === "ONLINE") bumpPresenceIdle(userId);
    void notifyPresencePeers(userId, snapshotBucket(bucket));
  });

  socket.on("disconnect", () => {
    const ch = socket.data.voiceChannelId as string | undefined;
    if (ch) {
      void leaveVoiceChannel(io, socket, userId, ch);
    }
    const left = decrementSocketCount(userId);
    if (!left) {
      void finalizePresenceOffline(userId);
    }
  });
});

const internalServer = createServer((req, res) => {
  if (req.method === "POST" && req.url === "/internal/broadcast") {
    void handleInternalBroadcast(req, res, io);
    return;
  }
  res.writeHead(404).end();
});

internalServer.listen(internalPort, "127.0.0.1", () => {
  // eslint-disable-next-line no-console
  console.log(`[phantom-socket] internal broadcast 127.0.0.1:${internalPort}`);
});

httpServer.listen(port, "127.0.0.1", () => {
  // eslint-disable-next-line no-console
  console.log(`[phantom-socket] io on 127.0.0.1:${port} (behind nginx)`);
});
