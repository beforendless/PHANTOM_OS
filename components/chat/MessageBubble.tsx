"use client";

import { clsx } from "clsx";

import type { ChatMessage } from "@/lib/chat-types";

import { chatAuthorLabel, reactionUserLabel, replyAuthorLabel } from "@/lib/chat-names";

import { ReactionBar } from "@/components/chat/ReactionBar";
import { VaultGallery } from "@/components/vault/VaultGallery";

export function MessageBubble({
  message,
  isSelf,
  canPin,
  onReply,
  onToggleReaction,
  onTogglePin,
}: {
  message: ChatMessage;
  isSelf: boolean;
  canPin: boolean;
  onReply: (m: ChatMessage) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onTogglePin: (messageId: string, pinned: boolean) => void;
}) {
  const attachments = message.attachments ?? [];
  const hasText = Boolean(message.content.trim());
  const replySnippet = message.replyTo
    ? (message.replyTo.content.trim() === "" ? "Attachment" : message.replyTo.content).slice(0, 120)
    : "";
  return (
    <div
      className={clsx(
        "group relative rounded-2xl border px-4 py-3 transition",
        message.isPinned
          ? "border-phantom-violet/50 bg-phantom-graphite/90 shadow-glow"
          : "border-white/5 bg-phantom-steel/50 hover:border-white/10",
        isSelf && "ml-8",
        !isSelf && "mr-8",
      )}
    >
      {message.isPinned ? (
        <span className="absolute -left-1 -top-1 rounded-br-lg border border-phantom-violet/40 bg-phantom-obsidian px-2 py-0.5 text-[9px] font-semibold uppercase tracking-widest text-phantom-violet-soft">
          Pinned
        </span>
      ) : null}
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-white">{chatAuthorLabel(message.author)}</p>
          {message.replyTo ? (
            <p className="mt-1 border-l-2 border-phantom-cyan/50 pl-2 text-xs text-zinc-500">
              Replying to {replyAuthorLabel(message.replyTo.author)}:{" "}
              <span className="text-zinc-400">{replySnippet}</span>
            </p>
          ) : null}
        </div>
        <time className="text-[10px] text-zinc-500">
          {new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </time>
      </div>
      {hasText ? (
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">{message.content}</p>
      ) : null}
      {attachments.length ? (
        <div className="mt-2">
          <VaultGallery uploads={attachments} />
        </div>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 opacity-80 transition group-hover:opacity-100">
        <div className="flex flex-wrap gap-2">
          {message.reactions.map((r) => (
            <span
              key={`${r.emoji}-${r.userId}`}
              className="rounded-full border border-white/10 bg-phantom-obsidian/80 px-2 py-0.5 text-xs text-zinc-300"
            >
              {r.emoji}{" "}
              <span className="text-[10px] text-zinc-500">{reactionUserLabel(r.user)}</span>
            </span>
          ))}
        </div>
        <ReactionBar onPick={(emoji) => onToggleReaction(message.id, emoji)} />
      </div>
      <div className="mt-2 flex gap-2 text-[11px] uppercase tracking-widest text-zinc-500">
        <button type="button" className="hover:text-phantom-cyan" onClick={() => onReply(message)}>
          Thread
        </button>
        {canPin ? (
          <button
            type="button"
            className="hover:text-phantom-violet-soft"
            onClick={() => onTogglePin(message.id, !message.isPinned)}
          >
            {message.isPinned ? "Unpin" : "Pin"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
