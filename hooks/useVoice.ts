"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { Socket } from "socket.io-client";

import { getSocket } from "@/lib/socket";
import { buildRtcConfiguration, WebRtcVoiceEngine } from "@/lib/voice-client";

export type VoiceUser = {
  userId: string;
  displayName: string;
  muted: boolean;
  deafened: boolean;
  speaking: boolean;
};

const SPEAKING_THRESHOLD = 0.045;
const SPEAKING_EMIT_MS = 220;

export function useVoice(userId: string, displayName: string) {
  const [voiceUsers, setVoiceUsers] = useState<VoiceUser[]>([]);
  const [joinedChannelId, setJoinedChannelId] = useState<string | null>(null);
  const [joinedSpaceId, setJoinedSpaceId] = useState<string | null>(null);
  const [selectedVoiceChannelId, setSelectedVoiceChannelId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [localSpeaking, setLocalSpeaking] = useState(false);
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());

  const mutedRef = useRef(muted);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const engineRef = useRef<WebRtcVoiceEngine | null>(null);
  const joinedChannelRef = useRef<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastRemoteSpeakingSent = useRef(false);
  const lastEmitAt = useRef(0);
  const lastLevelSpeaking = useRef(false);

  const stopSpeakingLoop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    try {
      analyserRef.current?.disconnect();
    } catch {
      /* ignore */
    }
    audioCtxRef.current?.close().catch(() => undefined);
    audioCtxRef.current = null;
    analyserRef.current = null;
    lastLevelSpeaking.current = false;
    lastRemoteSpeakingSent.current = false;
  }, []);

  const startSpeakingLoop = useCallback(
    (stream: MediaStream) => {
      stopSpeakingLoop();
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.88;
      source.connect(analyser);
      analyserRef.current = analyser;
      const data = new Uint8Array(analyser.frequencyBinCount);

      const loop = () => {
        const s = getSocket();
        const ch = joinedChannelRef.current;
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i]!;
        const level = sum / data.length / 255;
        const speaking = level > SPEAKING_THRESHOLD;
        if (speaking !== lastLevelSpeaking.current) {
          lastLevelSpeaking.current = speaking;
          setLocalSpeaking(speaking);
        }
        const now = Date.now();
        if (speaking !== lastRemoteSpeakingSent.current && ch && s?.connected) {
          if (now - lastEmitAt.current >= SPEAKING_EMIT_MS) {
            lastEmitAt.current = now;
            lastRemoteSpeakingSent.current = speaking;
            s.emit("voice:speaking", { channelId: ch, speaking });
          }
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    },
    [stopSpeakingLoop],
  );

  const leaveVoice = useCallback(() => {
    const s = getSocket();
    const ch = joinedChannelRef.current;
    if (s?.connected && ch) {
      s.emit("voice:leave", { channelId: ch });
    }
    stopSpeakingLoop();
    engineRef.current?.destroy();
    engineRef.current = null;
    joinedChannelRef.current = null;
    setJoinedChannelId(null);
    setJoinedSpaceId(null);
    setVoiceUsers([]);
    setRemoteStreams(new Map());
    setLocalSpeaking(false);
  }, [stopSpeakingLoop]);

  const joinVoice = useCallback(
    async (spaceId: string, channelId: string) => {
      const s = getSocket();
      if (!s?.connected) return;
      if (joinedChannelRef.current === channelId) return;

      if (joinedChannelRef.current && joinedChannelRef.current !== channelId) {
        leaveVoice();
      }

      const engine = new WebRtcVoiceEngine(s, userId, buildRtcConfiguration());
      engine.setRemoteStreamHandler((remoteUserId, stream) => {
        setRemoteStreams((prev) => {
          const n = new Map(prev);
          if (stream) n.set(remoteUserId, stream);
          else n.delete(remoteUserId);
          return n;
        });
      });

      let stream: MediaStream;
      try {
        stream = await engine.acquireLocalAudio();
      } catch {
        engine.destroy();
        return;
      }

      engineRef.current = engine;
      joinedChannelRef.current = channelId;
      setJoinedChannelId(channelId);
      setJoinedSpaceId(spaceId);

      engine.attachToVoiceChannel(channelId);
      engine.setLocalMuted(mutedRef.current);

      s.emit("voice:join", { spaceId, channelId, displayName });
      startSpeakingLoop(stream);
    },
    [displayName, leaveVoice, startSpeakingLoop, userId],
  );

  useEffect(() => {
    engineRef.current?.setLocalMuted(muted);
    const s = getSocket();
    const ch = joinedChannelRef.current;
    if (s?.connected && ch) {
      s.emit("voice:state", { channelId: ch, muted, deafened });
    }
  }, [muted, deafened]);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);
  const toggleDeafen = useCallback(() => setDeafened((d) => !d), []);

  useEffect(() => {
    const s = getSocket() as Socket | null;
    if (!s) return;

    const mesh = (users: VoiceUser[]) => {
      const ids = users.map((u) => u.userId);
      engineRef.current?.syncMeshPeers(ids);
    };

    const onUsers = (payload: { channelId?: string; users?: VoiceUser[] }) => {
      if (!payload?.users || payload.channelId !== joinedChannelRef.current) return;
      setVoiceUsers(payload.users);
      mesh(payload.users);
    };

    const onJoined = (payload: { channelId?: string; user?: VoiceUser }) => {
      if (!payload?.user || payload.channelId !== joinedChannelRef.current) return;
      setVoiceUsers((prev) => {
        const others = prev.filter((u) => u.userId !== payload.user!.userId);
        const next = [...others, payload.user!];
        queueMicrotask(() => mesh(next));
        return next;
      });
    };

    const onLeft = (payload: { channelId?: string; userId?: string }) => {
      if (!payload.userId) return;
      if (payload.channelId && payload.channelId !== joinedChannelRef.current) return;
      setVoiceUsers((prev) => {
        const next = prev.filter((u) => u.userId !== payload.userId);
        queueMicrotask(() => mesh(next));
        return next;
      });
      engineRef.current?.removePeer(payload.userId);
      setRemoteStreams((p) => {
        const n = new Map(p);
        n.delete(payload.userId!);
        return n;
      });
    };

    const onOffer = (pl: { fromUserId?: string; channelId?: string; sdp?: string; type?: RTCSdpType }) => {
      if (!pl.fromUserId || !pl.sdp || !pl.type || pl.channelId !== joinedChannelRef.current) return;
      void engineRef.current?.onOffer(pl.fromUserId, pl.sdp, pl.type);
    };

    const onIce = (pl: { fromUserId?: string; channelId?: string; candidate?: RTCIceCandidateInit }) => {
      if (!pl.fromUserId || !pl.candidate || pl.channelId !== joinedChannelRef.current) return;
      void engineRef.current?.addIceFromRemote(pl.fromUserId, pl.candidate);
    };

    const onAnswer = (pl: { fromUserId?: string; channelId?: string; sdp?: string; type?: RTCSdpType }) => {
      if (!pl.fromUserId || !pl.sdp || !pl.type || pl.channelId !== joinedChannelRef.current) return;
      void engineRef.current?.onAnswer(pl.fromUserId, pl.sdp, pl.type);
    };

    const onState = (pl: {
      channelId?: string;
      userId?: string;
      muted?: boolean;
      deafened?: boolean;
    }) => {
      if (
        !pl.userId ||
        typeof pl.muted !== "boolean" ||
        typeof pl.deafened !== "boolean" ||
        pl.channelId !== joinedChannelRef.current
      ) {
        return;
      }
      setVoiceUsers((prev) =>
        prev.map((u) =>
          u.userId === pl.userId ? { ...u, muted: pl.muted!, deafened: pl.deafened! } : u,
        ),
      );
    };

    const onSpeaking = (pl: { channelId?: string; userId?: string; speaking?: boolean }) => {
      if (
        !pl.userId ||
        typeof pl.speaking !== "boolean" ||
        pl.channelId !== joinedChannelRef.current
      ) {
        return;
      }
      setVoiceUsers((prev) =>
        prev.map((u) => (u.userId === pl.userId ? { ...u, speaking: pl.speaking! } : u)),
      );
    };

    const onVoiceError = () => {
      if (joinedChannelRef.current) leaveVoice();
    };

    s.on("voice:error", onVoiceError);
    s.on("voice:users", onUsers);
    s.on("voice:user-joined", onJoined);
    s.on("voice:user-left", onLeft);
    s.on("voice:offer", onOffer);
    s.on("voice:answer", onAnswer);
    s.on("voice:ice-candidate", onIce);
    s.on("voice:state", onState);
    s.on("voice:speaking", onSpeaking);

    return () => {
      s.off("voice:error", onVoiceError);
      s.off("voice:users", onUsers);
      s.off("voice:user-joined", onJoined);
      s.off("voice:user-left", onLeft);
      s.off("voice:offer", onOffer);
      s.off("voice:answer", onAnswer);
      s.off("voice:ice-candidate", onIce);
      s.off("voice:state", onState);
      s.off("voice:speaking", onSpeaking);
    };
  }, [leaveVoice]);

  useEffect(() => {
    return () => {
      const s = getSocket();
      const ch = joinedChannelRef.current;
      stopSpeakingLoop();
      engineRef.current?.destroy();
      engineRef.current = null;
      if (s?.connected && ch) {
        s.emit("voice:leave", { channelId: ch });
      }
      joinedChannelRef.current = null;
    };
  }, [stopSpeakingLoop]);

  return {
    voiceUsers,
    joinedChannelId,
    joinedSpaceId,
    selectedVoiceChannelId,
    setSelectedVoiceChannelId,
    joinVoice,
    leaveVoice,
    muted,
    deafened,
    toggleMute,
    toggleDeafen,
    localSpeaking,
    remoteStreams,
  };
}
