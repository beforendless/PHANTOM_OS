"use client";

import { useCallback, useEffect, useState } from "react";

import { getSocket } from "@/lib/socket";
import { usePresenceHeartbeat } from "@/hooks/usePresenceHeartbeat";

import { ActivityStatus } from "@/components/activity/ActivityStatus";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";
import { UserPresence } from "@/components/social/UserPresence";

export function PhantomShellHud({ userId }: { userId: string }) {
  const [unread, setUnread] = useState(0);
  const [selfPresence, setSelfPresence] = useState({ state: "ONLINE", label: "" as string });

  usePresenceHeartbeat(userId);

  const sweepUnread = useCallback(async () => {
    const res = await fetch("/api/notifications?limit=1");
    const json = (await res.json()) as { ok?: boolean; data?: { unreadCount?: number } };
    const c = typeof json?.data?.unreadCount === "number" ? json.data!.unreadCount : 0;
    setUnread(c);
  }, []);

  useEffect(() => {
    void sweepUnread();
  }, [sweepUnread]);

  useEffect(() => {
    const sock = getSocket();
    if (!sock) return;
    const onSelf = (p: unknown) => {
      if (!p || typeof p !== "object") return;
      const pay = p as {
        userId?: string;
        state?: string;
        activityLabel?: string | null;
        activityType?: string | null;
      };
      if (pay.userId !== userId) return;
      const lbl =
        typeof pay.activityLabel === "string" && pay.activityLabel.length
          ? pay.activityLabel
          : typeof pay.activityType === "string" && pay.activityType.length
            ? pay.activityType.replace(/_/g, " ")
            : "";
      setSelfPresence({
        state: typeof pay.state === "string" ? pay.state : "ONLINE",
        label: lbl,
      });
    };
    sock.on("presence:updated", onSelf);
    return () => {
      sock.off("presence:updated", onSelf);
    };
  }, [userId]);

  return (
    <div className="flex shrink-0 items-center gap-4">
      <UserPresence state={selfPresence.state} label={selfPresence.label} />
      <ActivityStatus compact />
      <NotificationCenter unread={unread} onUnreadSweep={sweepUnread} />
    </div>
  );
}
