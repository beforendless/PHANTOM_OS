"use client";

import { useEffect, useState } from "react";

import { getSocket } from "@/lib/socket";

export type PresenceShape = {
  state: string;
  activityType?: string | null;
  activityLabel?: string | null;
  voiceSpeaking?: boolean;
  voiceChannelId?: string | null;
};

export function usePeersPresence(peerIds: string[]) {
  const [record, setRecord] = useState<Record<string, PresenceShape>>({});

  const key = peerIds.slice().sort().join(",");

  useEffect(() => {
    const s = getSocket();
    if (!s) return;
    const onUpd = (p: unknown) => {
      if (!p || typeof p !== "object") return;
      const pay = p as PresenceShape & { userId?: string };
      const uid = pay.userId;
      if (typeof uid !== "string") return;
      if (!peerIds.includes(uid)) return;
      const nextSlice: PresenceShape = {
        state: typeof pay.state === "string" ? pay.state : "OFFLINE",
        activityLabel: typeof pay.activityLabel === "string" ? pay.activityLabel : pay.activityLabel ?? null,
        activityType: typeof pay.activityType === "string" ? pay.activityType : pay.activityType ?? null,
        voiceSpeaking: Boolean(pay.voiceSpeaking),
        voiceChannelId: typeof pay.voiceChannelId === "string" ? pay.voiceChannelId : pay.voiceChannelId ?? null,
      };
      setRecord((prev) => ({ ...prev, [uid]: nextSlice }));
    };
    s.on("presence:updated", onUpd);
    return () => {
      s.off("presence:updated", onUpd);
    };
  }, [key, peerIds]);

  useEffect(() => {
    setRecord((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (!peerIds.includes(k)) delete next[k];
      });
      return next;
    });
  }, [key, peerIds]);

  const map = peerIds.reduce<Record<string, PresenceShape>>((acc, id) => {
    acc[id] = record[id] ?? {
      state: "OFFLINE",
      activityLabel: null,
      activityType: null,
      voiceSpeaking: false,
      voiceChannelId: null,
    };
    return acc;
  }, {});

  return map;
}
