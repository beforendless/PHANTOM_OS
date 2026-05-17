"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";

type Ch = { id: string; name: string; archived: boolean; position: number };

export function ChannelManager({
  spaceId,
  textChannels,
  voiceChannels,
  onChanged,
}: {
  spaceId: string;
  textChannels: Ch[];
  voiceChannels: Ch[];
  onChanged: () => void;
}) {
  const [kind, setKind] = useState<"text" | "voice">("text");
  const [name, setName] = useState("");

  const act = useCallback(
    async (fn: () => Promise<Response>) => {
      const res = await fn();
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        window.alert(j.error?.message ?? "Request failed");
        return;
      }
      onChanged();
    },
    [onChanged],
  );

  async function createChannel() {
    const n = name.trim();
    if (!n) return;
    await act(() =>
      fetch("/api/admin/channels", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId, kind, name: n }),
      }),
    );
    setName("");
  }

  function Row({ ch, k }: { ch: Ch; k: "text" | "voice" }) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-black/30 px-3 py-2">
        <div>
          <p className="text-sm text-white">{ch.name}</p>
          <p className="text-[10px] uppercase tracking-widest text-zinc-500">
            {k} · pos {ch.position}
            {ch.archived ? " · archived" : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-lg border border-white/10 px-2 py-1 text-[10px] uppercase tracking-wider text-zinc-300 hover:border-phantom-cyan/40"
            onClick={() =>
              void act(() =>
                fetch(`/api/admin/channels/${ch.id}`, {
                  method: "PATCH",
                  credentials: "include",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ archived: !ch.archived }),
                }),
              )
            }
          >
            {ch.archived ? "Restore" : "Archive"}
          </button>
          <button
            type="button"
            className="rounded-lg border border-phantom-danger/35 px-2 py-1 text-[10px] uppercase tracking-wider text-phantom-danger hover:bg-phantom-danger/10"
            onClick={() => {
              if (!confirm("Delete channel and messages?")) return;
              void act(() =>
                fetch(`/api/admin/channels/${ch.id}`, { method: "DELETE", credentials: "include" }),
              );
            }}
          >
            Delete
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-black/25 p-4 backdrop-blur-xl">
        <p className="text-[10px] uppercase tracking-[0.35em] text-phantom-cyan/80">Forge</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as "text" | "voice")}
            className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
          >
            <option value="text">Text</option>
            <option value="voice">Voice</option>
          </select>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Channel name"
            className="min-w-[160px] flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-phantom-violet/45"
          />
          <Button type="button" onClick={() => void createChannel()}>
            Create
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-widest text-zinc-500">Text relays</p>
          {textChannels.map((ch) => (
            <Row key={ch.id} ch={ch} k="text" />
          ))}
        </div>
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-widest text-zinc-500">Voice wells</p>
          {voiceChannels.map((ch) => (
            <Row key={ch.id} ch={ch} k="voice" />
          ))}
        </div>
      </div>
    </div>
  );
}
