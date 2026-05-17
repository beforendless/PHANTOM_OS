"use client";

import { useEffect, useState } from "react";

import { getSocket } from "@/lib/socket";

import { NotificationItem } from "@/components/notifications/NotificationItem";
import { UnreadBadge } from "@/components/notifications/UnreadBadge";

type Row = {
  id: string;
  type: string;
  title?: string | null;
  content?: string | null;
  readAt?: string | Date | null;
};

export function NotificationBell({
  unread,
  onUnreadSweep,
}: {
  unread: number;
  onUnreadSweep: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);

  const loadRows = async () => {
    const res = await fetch("/api/notifications?limit=36");
    const json = (await res.json()) as { ok?: boolean; data?: { notifications?: Row[] } };
    setRows(Array.isArray(json?.data?.notifications) ? json.data!.notifications! : []);
  };

  useEffect(() => {
    void loadRows();
  }, []);

  useEffect(() => {
    const s = getSocket();
    if (!s) return;
    const refresh = () => {
      void loadRows();
      void onUnreadSweep();
    };
    s.on("notification:new", refresh);
    s.on("notification:updated", refresh);
    return () => {
      s.off("notification:new", refresh);
      s.off("notification:updated", refresh);
    };
  }, [onUnreadSweep]);

  const markOpen = async (id: string) => {
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationIds: [id] }),
    });
    await loadRows();
    await onUnreadSweep();
  };

  const markAll = async () => {
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    await loadRows();
    await onUnreadSweep();
  };

  return (
    <div className="relative flex items-center gap-5">
      {open ? (
        <div className="fade-in-slide absolute right-0 top-[120%] z-40 mt-3 w-[360px] max-w-[calc(100vw-2rem)] rounded-3xl border border-white/[0.08] bg-[#09090dd9] p-4 shadow-[0_0_64px_rgba(146,138,255,0.52)] backdrop-blur-3xl ring-2 ring-black/72">
          <header className="mb-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.35em] text-phantom-cyan/85">Ingress log</p>
              <h3 className="text-xs font-semibold text-white">Notification core</h3>
            </div>
            <button
              type="button"
              onClick={() => void markAll()}
              className="rounded-full border border-white/10 px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-zinc-500 hover:border-phantom-cyan/65 hover:text-phantom-cyan"
            >
              clear unread
            </button>
          </header>
          <div className="flex max-h-[58vh] flex-col gap-2 overflow-y-auto pr-1 scrollbar-thin">
            {rows.length ? (
              rows.map((item) => {
                const readAt = item.readAt ? String(item.readAt) : null;
                return (
                  <NotificationItem
                    key={item.id}
                    type={item.type}
                    title={(item.title as string | null | undefined) ?? null}
                    content={(item.content as string | null | undefined) ?? null}
                    unread={!readAt}
                    onOpen={() => void markOpen(item.id)}
                  />
                );
              })
            ) : (
              <p className="px-4 py-16 text-center text-xs text-zinc-500">
                Lattice quiet — channels and social actions surface here instantly.
              </p>
            )}
          </div>
        </div>
      ) : null}

      <div className="relative">
        <UnreadBadge count={unread} />
        <button
          type="button"
          aria-label="open notifications"
          onClick={() => {
            setOpen(!open);
            void loadRows();
          }}
          className="relative grid h-11 w-11 place-items-center rounded-2xl border border-white/[0.06] bg-gradient-to-br from-white/[0.12] via-black to-black text-base text-white shadow-[0_0_22px_rgba(46,230,255,0.10)] backdrop-blur-2xl hover:border-white/35"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="currentColor">
            <path d="M12 2a7 7 0 016.996 7.058L19 22H5l.004-12.942A7 7 0 0112 2zm1 22h-2a1 1 0 01-.117-1.993L11 22h2a1 1 0 01.117 1.993L13 24z" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export function NotificationCenter(props: Parameters<typeof NotificationBell>[0]) {
  return <NotificationBell {...props} />;
}
