"use client";

import { useEffect } from "react";

import { getSocket } from "@/lib/socket";

/** Keeps realtime presence warmed and aligned with visibility (server also applies idle windows). */
export function usePresenceHeartbeat(userId: string) {
  useEffect(() => {
    const sock = getSocket();
    if (!sock) return;
    const pulse = () => sock.emit("presence:update", { state: "ONLINE" });

    pulse();
    const timer = window.setInterval(pulse, 45_000);
    const onVis = () => {
      pulse();
      if (document.visibilityState === "hidden") {
        sock.emit("presence:update", { state: "IDLE" });
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [userId]);
}
