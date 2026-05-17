"use client";

import type { ChatMessage, ChatSpace } from "@/lib/chat-types";

import { ChannelList } from "@/components/chat/ChannelList";
import { MessageComposer } from "@/components/chat/MessageComposer";
import { MessageList } from "@/components/chat/MessageList";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
import { VoiceChannelList } from "@/components/voice/VoiceChannelList";
import { PhantomFriendsColumn } from "@/components/chat/PhantomFriendsColumn";

export function ChatLayout({
  spaces,
  activeSpaceId,
  onSelectSpace,
  activeSpace,
  activeChannelId,
  onSelectChannel,
  messages,
  typingNames,
  unread,
  userId,
  canPin,
  replyTo,
  setReplyTo,
  sendMessage,
  notifyTyping,
  toggleReaction,
  togglePin,
  selectedVoiceChannelId,
  setSelectedVoiceChannelId,
  joinedVoiceChannelId,
  voicePanel,
}: {
  spaces: ChatSpace[];
  activeSpaceId: string | null;
  onSelectSpace: (id: string) => void;
  activeSpace: ChatSpace | null;
  activeChannelId: string | null;
  onSelectChannel: (id: string) => void;
  messages: ChatMessage[];
  typingNames: string[];
  unread: Record<string, number>;
  userId: string;
  canPin: boolean;
  replyTo: ChatMessage | null;
  setReplyTo: (m: ChatMessage | null) => void;
  sendMessage: (t: string, uploadIds?: string[]) => void;
  notifyTyping: () => void;
  toggleReaction: (id: string, emoji: string) => void;
  togglePin: (id: string, pinned: boolean) => void;
  selectedVoiceChannelId: string | null;
  setSelectedVoiceChannelId: (id: string | null) => void;
  joinedVoiceChannelId: string | null;
  voicePanel: React.ReactNode;
}) {
  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-[420px] gap-4">
      <PhantomFriendsColumn userId={userId} />

      <aside className="flex w-56 shrink-0 flex-col overflow-hidden rounded-3xl border border-white/5 bg-phantom-graphite/60 shadow-[0_0_48px_rgba(107,92,255,0.08)] backdrop-blur-xl">
        <div className="border-b border-white/5 p-3">
          <label className="text-[10px] uppercase tracking-widest text-zinc-500">Space</label>
          <select
            className="mt-1 w-full rounded-xl border border-white/10 bg-phantom-obsidian px-3 py-2 text-sm text-white outline-none"
            value={activeSpaceId ?? ""}
            onChange={(e) => onSelectSpace(e.target.value)}
          >
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ChannelList
            space={activeSpace}
            activeChannelId={activeChannelId}
            onSelectChannel={onSelectChannel}
            unread={unread}
          />
          <div className="my-2 border-t border-white/5" />
          <VoiceChannelList
            channels={activeSpace?.voiceChannels ?? []}
            selectedId={selectedVoiceChannelId}
            joinedId={joinedVoiceChannelId}
            onSelect={(id) => setSelectedVoiceChannelId(id)}
          />
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-3xl border border-white/5 bg-phantom-steel/30 shadow-[0_0_60px_rgba(46,230,255,0.06)] backdrop-blur-xl">
        <header className="flex items-center justify-between border-b border-white/5 px-6 py-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.35em] text-phantom-cyan/70">Conduit</p>
            <h2 className="text-lg font-medium text-white">
              {activeSpace?.textChannels.find((c) => c.id === activeChannelId)?.name ?? "Select channel"}
            </h2>
          </div>
          <div className="h-2 w-2 rounded-full bg-phantom-signal shadow-glow-cyan" />
        </header>
        <MessageList
          messages={messages}
          userId={userId}
          canPin={canPin}
          onReply={setReplyTo}
          onToggleReaction={toggleReaction}
          onTogglePin={(id, pinned) => void togglePin(id, pinned)}
        />
        <TypingIndicator names={typingNames} />
        <MessageComposer
          channelId={activeChannelId}
          replyTo={replyTo}
          onClearReply={() => setReplyTo(null)}
          onSend={(t, ids) => void sendMessage(t, ids)}
          onTyping={notifyTyping}
        />
      </section>

      {voicePanel}
    </div>
  );
}
