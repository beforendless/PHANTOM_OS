"use client";

import { Button } from "@/components/ui/Button";

export function VoiceControls({
  joined,
  muted,
  deafened,
  onToggleMute,
  onToggleDeafen,
  onLeave,
}: {
  joined: boolean;
  muted: boolean;
  deafened: boolean;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onLeave: () => void;
}) {
  if (!joined) return null;
  return (
    <div className="flex flex-wrap gap-2 border-t border-white/5 px-3 py-3">
      <Button type="button" variant={muted ? "primary" : "ghost"} className="text-xs" onClick={onToggleMute}>
        {muted ? "Unmute" : "Mute"}
      </Button>
      <Button type="button" variant={deafened ? "primary" : "ghost"} className="text-xs" onClick={onToggleDeafen}>
        {deafened ? "Undeafen" : "Deafen"}
      </Button>
      <Button type="button" variant="ghost" className="text-xs text-phantom-danger" onClick={onLeave}>
        Leave voice
      </Button>
    </div>
  );
}
