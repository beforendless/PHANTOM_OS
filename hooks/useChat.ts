"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { ChatMessage, ChatSpace } from "@/lib/chat-types";
import { getSocket } from "@/lib/socket";

function sortMessages(rows: ChatMessage[]): ChatMessage[] {
  return [...rows].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

function withAttachments(m: ChatMessage | (ChatMessage & { uploads?: ChatMessage["attachments"] })) {
  const x = m as ChatMessage & { uploads?: ChatMessage["attachments"] };
  const attachments =
    (x.attachments?.length ? x.attachments : x.uploads) ?? [];
  const { uploads: _omit, ...rest } = x;
  return { ...(rest as ChatMessage), attachments };
}

function mergeById(prev: ChatMessage[], incoming: ChatMessage): ChatMessage[] {
  const map = new Map(prev.map((m) => [m.id, m]));
  const next = withAttachments(incoming) as ChatMessage;
  map.set(next.id, next);
  return sortMessages([...map.values()]);
}

const DEBOUNCE_MS = 2000;

export function useChat(userId: string) {
  const [spaces, setSpaces] = useState<ChatSpace[]>([]);
  const [activeSpaceId, setActiveSpaceId] = useState<string | null>(null);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typing, setTyping] = useState<Record<string, string>>({});
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);

  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingActive = useRef(false);

  const loadSpaces = useCallback(async () => {
    const res = await fetch("/api/spaces");
    const json = (await res.json()) as {
      ok: boolean;
      data?: ChatSpace[];
    };
    if (!json.ok || !json.data) return;
    setSpaces(json.data);
  }, []);

  useEffect(() => {
    void loadSpaces();
  }, [loadSpaces]);

  useEffect(() => {
    const s = getSocket();
    if (!s) return;
    const onAdminChannel = () => {
      void loadSpaces();
    };
    s.on("admin:channel-updated", onAdminChannel);
    return () => {
      s.off("admin:channel-updated", onAdminChannel);
    };
  }, [loadSpaces]);

  const selectSpace = useCallback((id: string) => {
    setActiveSpaceId(id);
    setTyping({});
    setMessages([]);
  }, []);

  const selectChannel = useCallback((id: string) => {
    setActiveChannelId(id);
    setUnread((u) => ({ ...u, [id]: 0 }));
    setTyping({});
  }, []);

  useEffect(() => {
    const s = getSocket();
    if (!s) return;
    const onDisabled = (p: { userId?: string }) => {
      if (p.userId === userId) {
        window.location.href = "/login";
      }
    };
    s.on("admin:user-disabled", onDisabled);
    return () => {
      s.off("admin:user-disabled", onDisabled);
    };
  }, [userId]);

  useEffect(() => {
    if (!activeSpaceId) return;
    const sp = spaces.find((s) => s.id === activeSpaceId);
    if (!sp) return;
    setActiveChannelId((ch) => {
      if (ch && sp.textChannels.some((c) => c.id === ch)) return ch;
      return sp.textChannels[0]?.id ?? null;
    });
  }, [activeSpaceId, spaces]);

  useEffect(() => {
    if (spaces.length && !activeSpaceId) {
      setActiveSpaceId(spaces[0]!.id);
    }
  }, [spaces, activeSpaceId]);

  const loadMessages = useCallback(async (channelId: string) => {
    const res = await fetch(`/api/channels/${channelId}/messages`);
    const json = (await res.json()) as { ok: boolean; data?: ChatMessage[] };
    if (!json.ok || !json.data) return;
    setMessages(sortMessages(json.data.map((m) => withAttachments(m) as ChatMessage)));
  }, []);

  useEffect(() => {
    if (!activeChannelId) {
      setMessages([]);
      return;
    }
    void loadMessages(activeChannelId);
  }, [activeChannelId, loadMessages]);

  useEffect(() => {
    const s = getSocket();
    if (!s || !activeSpaceId || !activeChannelId) return;

    s.emit("space:join", { spaceId: activeSpaceId });
    s.emit("channel:join", { channelId: activeChannelId, spaceId: activeSpaceId });

    function onNew(payload: { message: ChatMessage }) {
      if (payload.message.channelId !== activeChannelId) return;
      setMessages((prev) => mergeById(prev, payload.message));
    }

    function onTyping(payload: {
      channelId: string;
      userId: string;
      displayName: string;
      isTyping: boolean;
    }) {
      if (payload.channelId !== activeChannelId) return;
      if (payload.userId === userId) return;
      setTyping((prev) => {
        const next = { ...prev };
        if (payload.isTyping) next[payload.userId] = payload.displayName;
        else delete next[payload.userId];
        return next;
      });
    }

    function onReaction(payload: { messageId: string; reactions: ChatMessage["reactions"] }) {
      setMessages((prev) =>
        prev.map((m) => (m.id === payload.messageId ? { ...m, reactions: payload.reactions } : m)),
      );
    }

    function onPin(payload: { messageId: string; isPinned: boolean; channelId?: string }) {
      if (payload.channelId && payload.channelId !== activeChannelId) {
        return;
      }
      setMessages((prev) =>
        prev.map((m) => (m.id === payload.messageId ? { ...m, isPinned: payload.isPinned } : m)),
      );
    }

    function onUnread(payload: { channelId: string }) {
      if (payload.channelId === activeChannelId) return;
      setUnread((u) => ({ ...u, [payload.channelId]: (u[payload.channelId] ?? 0) + 1 }));
    }

    function onDeleted(payload: { messageId: string; channelId?: string }) {
      if (payload.channelId && payload.channelId !== activeChannelId) return;
      setMessages((prev) => prev.filter((m) => m.id !== payload.messageId));
    }

    s.on("message:new", onNew);
    s.on("message:typing", onTyping);
    s.on("reaction:updated", onReaction);
    s.on("message:pinned", onPin);
    s.on("channel:unread", onUnread);
    s.on("message:deleted", onDeleted);

    return () => {
      s.off("message:new", onNew);
      s.off("message:typing", onTyping);
      s.off("reaction:updated", onReaction);
      s.off("message:pinned", onPin);
      s.off("channel:unread", onUnread);
      s.off("message:deleted", onDeleted);
    };
  }, [activeSpaceId, activeChannelId, userId]);

  useEffect(() => {
    const s = getSocket();
    if (!s || !activeSpaceId || !activeChannelId) return;
    s.emit("channel:join", { channelId: activeChannelId, spaceId: activeSpaceId });
  }, [activeChannelId, activeSpaceId]);

  const flushTyping = useCallback(() => {
    const s = getSocket();
    if (!s || !activeSpaceId || !activeChannelId) return;
    if (typingActive.current) {
      typingActive.current = false;
      s.emit("message:typing", {
        spaceId: activeSpaceId,
        channelId: activeChannelId,
        isTyping: false,
      });
    }
    if (typingTimer.current) {
      clearTimeout(typingTimer.current);
      typingTimer.current = null;
    }
  }, [activeChannelId, activeSpaceId]);

  const sendMessage = useCallback(
    async (content: string, uploadIds?: string[]) => {
      if (!activeSpaceId || !activeChannelId) return;
      flushTyping();
      const ids = [...new Set((uploadIds ?? []).filter(Boolean))].slice(0, 14);
      const body: { content: string; replyToId?: string; uploadIds?: string[] } = {
        content,
        replyToId: replyTo?.id ?? undefined,
      };
      if (ids.length) body.uploadIds = ids;

      const s = getSocket();
      if (s?.connected) {
        s.emit("message:send", {
          spaceId: activeSpaceId,
          channelId: activeChannelId,
          content,
          replyToId: replyTo?.id ?? undefined,
          uploadIds: ids,
        });
      } else {
        const res = await fetch(`/api/channels/${activeChannelId}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const json = (await res.json()) as { ok: boolean; data?: ChatMessage };
        if (json.ok && json.data !== undefined) {
          const created = json.data;
          setMessages((prev) => mergeById(prev, created));
        }
      }
      setReplyTo(null);
    },
    [activeChannelId, activeSpaceId, replyTo, flushTyping],
  );

  const notifyTyping = useCallback(() => {
    const s = getSocket();
    if (!s || !activeSpaceId || !activeChannelId) return;
    if (!typingActive.current) {
      typingActive.current = true;
      s.emit("message:typing", {
        spaceId: activeSpaceId,
        channelId: activeChannelId,
        isTyping: true,
      });
    }
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      typingActive.current = false;
      s.emit("message:typing", {
        spaceId: activeSpaceId,
        channelId: activeChannelId,
        isTyping: false,
      });
    }, DEBOUNCE_MS);
  }, [activeChannelId, activeSpaceId]);

  const toggleReaction = useCallback(
    async (messageId: string, emoji: string) => {
      const s = getSocket();
      if (s?.connected) {
        s.emit("reaction:toggle", { messageId, emoji });
        return;
      }
      await fetch(`/api/messages/${messageId}/reactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emoji }),
      });
      if (activeChannelId) void loadMessages(activeChannelId);
    },
    [activeChannelId, loadMessages],
  );

  const togglePin = useCallback(
    async (messageId: string, pinned: boolean, canPin: boolean) => {
      if (!canPin) return;
      const s = getSocket();
      if (s?.connected) {
        s.emit("message:pin", { messageId, pinned });
        return;
      }
      await fetch(`/api/messages/${messageId}/pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinned }),
      });
      if (activeChannelId) void loadMessages(activeChannelId);
    },
    [activeChannelId, loadMessages],
  );

  const activeSpace = useMemo(
    () => spaces.find((s) => s.id === activeSpaceId) ?? null,
    [spaces, activeSpaceId],
  );

  return {
    spaces,
    activeSpace,
    activeSpaceId,
    activeChannelId,
    selectSpace,
    selectChannel,
    messages,
    typing,
    unread,
    replyTo,
    setReplyTo,
    sendMessage,
    notifyTyping,
    toggleReaction,
    togglePin,
    reloadMessages: loadMessages,
  };
}
