"use client";

import { useEffect, useMemo } from "react";

import { ChatLayout } from "@/components/chat/ChatLayout";
import { VoicePanel } from "@/components/voice/VoicePanel";
import { useChat } from "@/hooks/useChat";
import { useVoice } from "@/hooks/useVoice";
import { canPinInSpace } from "@/lib/permissions";
import { getSocket } from "@/lib/socket";

export function ChatWorkspace({ userId, displayName }: { userId: string; displayName: string }) {
  const chat = useChat(userId);
  const voice = useVoice(userId, displayName);
  const {
    setSelectedVoiceChannelId,
    leaveVoice,
    joinedChannelId,
    joinedSpaceId,
    joinVoice,
    toggleMute,
    toggleDeafen,
    selectedVoiceChannelId,
    voiceUsers,
    remoteStreams,
    localSpeaking,
    muted,
    deafened,
  } = voice;

  const typingNames = useMemo(() => Object.values(chat.typing), [chat.typing]);

  const canPin = chat.activeSpace ? canPinInSpace(chat.activeSpace.viewerRole) : false;

  useEffect(() => {
    const sp = chat.spaces.find((s) => s.id === chat.activeSpaceId);
    const first = sp?.voiceChannels[0];
    setSelectedVoiceChannelId(first?.id ?? null);
  }, [chat.activeSpaceId, chat.spaces, setSelectedVoiceChannelId]);

  useEffect(() => {
    if (joinedChannelId && joinedSpaceId && chat.activeSpaceId !== joinedSpaceId) {
      leaveVoice();
    }
  }, [chat.activeSpaceId, joinedChannelId, joinedSpaceId, leaveVoice]);

  useEffect(() => {
    const sp = chat.spaces.find((s) => s.id === chat.activeSpaceId);
    const voiceLabel = joinedChannelId
      ? sp?.voiceChannels.find((v) => v.id === joinedChannelId)?.name
      : undefined;

    void fetch("/api/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        joinedChannelId
          ? {
              type: "IN_VOICE",
              status: "ACTIVE",
              metadata: { channelId: joinedChannelId, label: voiceLabel ?? "", spaceId: chat.activeSpaceId },
            }
          : { type: "SIGNAL_BRIDGE", status: "ACTIVE", metadata: { surface: "conduit.text" } },
      ),
    }).catch(() => undefined);

    const sock = getSocket();
    sock?.emit("presence:update", {
      state: "ONLINE",
      activityType: joinedChannelId ? "IN_VOICE" : "TEXT_WORKSPACE",
      activityLabel: joinedChannelId ? (voiceLabel ? `Voice · ${voiceLabel}` : "Voice lattice") : "Conduit messaging",
      voiceChannelId: joinedChannelId ?? null,
    });
    // Presence voice amplitude is streamed server-side via `voice:speaking` handlers.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync on voice session edges, not per speaking frame
  }, [joinedChannelId, chat.activeSpaceId, chat.spaces]);

  const voicePanel = (
    <VoicePanel
      voiceChannels={chat.activeSpace?.voiceChannels ?? []}
      activeSpaceId={chat.activeSpaceId}
      selectedVoiceChannelId={selectedVoiceChannelId}
      joinedChannelId={joinedChannelId}
      voiceUsers={voiceUsers}
      remoteStreams={remoteStreams}
      localSpeaking={localSpeaking}
      muted={muted}
      deafened={deafened}
      userId={userId}
      joinVoice={joinVoice}
      leaveVoice={leaveVoice}
      toggleMute={toggleMute}
      toggleDeafen={toggleDeafen}
    />
  );

  return (
    <ChatLayout
      spaces={chat.spaces}
      activeSpaceId={chat.activeSpaceId}
      onSelectSpace={chat.selectSpace}
      activeSpace={chat.activeSpace}
      activeChannelId={chat.activeChannelId}
      onSelectChannel={chat.selectChannel}
      messages={chat.messages}
      typingNames={typingNames}
      unread={chat.unread}
      userId={userId}
      canPin={canPin}
      replyTo={chat.replyTo}
      setReplyTo={chat.setReplyTo}
      sendMessage={(text, ids) => void chat.sendMessage(text, ids)}
      notifyTyping={chat.notifyTyping}
      toggleReaction={(id, emoji) => void chat.toggleReaction(id, emoji)}
      togglePin={(id, pinned) => void chat.togglePin(id, pinned, canPin)}
      selectedVoiceChannelId={selectedVoiceChannelId}
      setSelectedVoiceChannelId={setSelectedVoiceChannelId}
      joinedVoiceChannelId={joinedChannelId}
      voicePanel={voicePanel}
    />
  );
}
