"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";

export function ModerationActions({
  onDidAct,
}: {
  onDidAct: () => void;
}) {
  const [messageId, setMessageId] = useState("");

  async function deleteMessage() {
    const id = messageId.trim();
    if (!id) return;
    if (!confirm("Permanently delete message?")) return;
    const res = await fetch(`/api/admin/messages/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      window.alert(j.error?.message ?? "Failed");
      return;
    }
    setMessageId("");
    onDidAct();
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-black/25 p-5 backdrop-blur-xl">
      <p className="text-[10px] uppercase tracking-[0.35em] text-phantom-danger/90">Purge</p>
      <p className="mt-2 text-xs text-zinc-500">
        Surgical message removal · logged · fanout over channels.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <input
          value={messageId}
          onChange={(e) => setMessageId(e.target.value)}
          placeholder="Message id"
          className="min-w-[220px] flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
        />
        <Button type="button" variant="ghost" onClick={() => void deleteMessage()}>
          Delete message
        </Button>
      </div>
    </div>
  );
}
