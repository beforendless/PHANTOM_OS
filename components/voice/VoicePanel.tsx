"use client";

import { Button } from "@/components/ui/Button";
import type { ChatVoiceChannel } from "@/lib/chat-types";

import { RemoteAudio } from "@/components/voice/RemoteAudio";
import { VoiceControls } from "@/components/voice/VoiceControls";
import { VoiceUserRow } from "@/components/voice/VoiceUserRow";

import type { VoiceUser } from "@/hooks/useVoice";

export function VoicePanel({
  voiceChannels,
  activeSpaceId,
  selectedVoiceChannelId,
  joinedChannelId,
  voiceUsers,
  remoteStreams,
  localSpeaking,
  muted,
  deafened,
  userId,
  joinVoice,
  leaveVoice,
  toggleMute,
  toggleDeafen,
}: {
  voiceChannels: ChatVoiceChannel[];
  activeSpaceId: string | null;
  selectedVoiceChannelId: string | null;
  joinedChannelId: string | null;
  voiceUsers: VoiceUser[];
  remoteStreams: Map<string, MediaStream>;
  localSpeaking: boolean;
  muted: boolean;
  deafened: boolean;
  userId: string;
  joinVoice: (spaceId: string, channelId: string) => void;
  leaveVoice: () => void;
  toggleMute: () => void;
  toggleDeafen: () => void;
}) {
  const activeName = voiceChannels.find((c) => c.id === joinedChannelId)?.name ?? null;

  return (
    <aside className="flex w-72 shrink-0 flex-col overflow-hidden rounded-3xl border border-white/5 bg-phantom-graphite/55 shadow-[0_0_40px_rgba(107,92,255,0.12)] backdrop-blur-xl">
      <div className="border-b border-white/5 px-4 py-4">
        <p className="text-[10px] uppercase tracking-[0.35em] text-phantom-violet-soft/90">Signal room</p>
        <h3 className="mt-1 text-sm font-medium text-white">{activeName ?? "Not connected"}</h3>
        <div className="mt-3 flex gap-2">
          <Button
            type="button"
            className="flex-1 text-xs"
            disabled={!activeSpaceId || !selectedVoiceChannelId}
            onClick={() => {
              if (activeSpaceId && selectedVoiceChannelId) {
                void joinVoice(activeSpaceId, selectedVoiceChannelId);
              }
            }}
          >
            Join relay
          </Button>
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2 py-3">
        {voiceUsers.map((u) => (
          <VoiceUserRow
            key={u.userId}
            user={u}
            isSelf={u.userId === userId}
            speaking={
              u.userId === userId ? localSpeaking && !muted : u.speaking && !u.muted
            }
          />
        ))}
      </div>
      <VoiceControls
        joined={Boolean(joinedChannelId)}
        muted={muted}
        deafened={deafened}
        onToggleMute={toggleMute}
        onToggleDeafen={toggleDeafen}
        onLeave={leaveVoice}
      />
      <RemoteAudio streams={remoteStreams} deafened={deafened} />
    </aside>
  );
}
