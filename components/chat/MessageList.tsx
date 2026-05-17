"use client";

import { useEffect, useRef } from "react";

import type { ChatMessage } from "@/lib/chat-types";

import { MessageBubble } from "@/components/chat/MessageBubble";

export function MessageList({
  messages,
  userId,
  canPin,
  onReply,
  onToggleReaction,
  onTogglePin,
}: {
  messages: ChatMessage[];
  userId: string;
  canPin: boolean;
  onReply: (m: ChatMessage) => void;
  onToggleReaction: (id: string, emoji: string) => void;
  onTogglePin: (id: string, pinned: boolean) => void;
}) {
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-2 py-4">
      {messages.map((m) => (
        <MessageBubble
          key={m.id}
          message={m}
          isSelf={m.authorId === userId}
          canPin={canPin}
          onReply={onReply}
          onToggleReaction={onToggleReaction}
          onTogglePin={onTogglePin}
        />
      ))}
      <div ref={bottom} />
    </div>
  );
}
