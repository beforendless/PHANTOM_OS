"use client";

import type { UserRole } from "@prisma/client";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";

import { requireOwner } from "@/lib/permissions";

import { ChannelManager } from "./ChannelManager";

type SpaceBrief = {
  id: string;
  name: string;
  slug: string;
  memberCount: number;
  textChannelCount: number;
  voiceChannelCount: number;
};

export function SpaceManager({ version, actorRole }: { version: number; actorRole: UserRole }) {
  const [spaces, setSpaces] = useState<SpaceBrief[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<{
    id: string;
    name: string;
    slug: string;
    members: {
      id: string;
      userId: string;
      role: UserRole;
      user: { id: string; username: string; displayName: string; role: UserRole; status: string };
    }[];
    textChannels: { id: string; name: string; archived: boolean; position: number }[];
    voiceChannels: { id: string; name: string; archived: boolean; position: number }[];
  } | null>(null);
  const [newName, setNewName] = useState("");
  const [transferTo, setTransferTo] = useState("");
  const [addMemberId, setAddMemberId] = useState("");

  const loadList = useCallback(async () => {
    const res = await fetch("/api/admin/spaces", { credentials: "include" });
    const json = (await res.json()) as { ok?: boolean; data?: { spaces?: SpaceBrief[] } };
    if (json.ok && json.data?.spaces) setSpaces(json.data.spaces);
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    const res = await fetch(`/api/admin/spaces/${id}`, { credentials: "include" });
    const json = (await res.json()) as { ok?: boolean; data?: { space: typeof detail } };
    if (json.ok && json.data?.space) setDetail(json.data.space);
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList, version]);

  useEffect(() => {
    if (selected) void loadDetail(selected);
    else setDetail(null);
  }, [selected, loadDetail, version]);

  async function patchSpace(body: Record<string, unknown>) {
    if (!selected) return;
    const res = await fetch(`/api/admin/spaces/${selected}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      window.alert(j.error?.message ?? "Update failed");
      return;
    }
    await loadDetail(selected);
    await loadList();
  }

  async function createSpace() {
    const n = newName.trim();
    if (!n) return;
    const res = await fetch("/api/admin/spaces", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: n }),
    });
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      window.alert(j.error?.message ?? "Create failed");
      return;
    }
    setNewName("");
    await loadList();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(220px,280px)_1fr]">
      <div className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-4 backdrop-blur-xl">
        <p className="text-[10px] uppercase tracking-[0.35em] text-phantom-cyan/80">Lattice</p>
        <div className="space-y-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New space name"
            className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none"
          />
          <Button type="button" className="w-full" onClick={() => void createSpace()}>
            Create space
          </Button>
        </div>
        <ul className="max-h-[420px] space-y-1 overflow-y-auto pt-2">
          {spaces.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setSelected(s.id)}
                className={`w-full rounded-xl border px-3 py-2 text-left text-sm transition ${
                  selected === s.id
                    ? "border-phantom-violet/45 bg-phantom-violet/10 text-white shadow-glow"
                    : "border-white/5 bg-black/30 text-zinc-300 hover:border-white/15"
                }`}
              >
                <span className="block font-medium">{s.name}</span>
                <span className="text-[10px] text-zinc-500">
                  {s.memberCount} · {s.textChannelCount}t / {s.voiceChannelCount}v
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-6">
        {!detail ? (
          <p className="text-sm text-zinc-500">Select a space to calibrate relays.</p>
        ) : (
          <>
            <div className="rounded-2xl border border-white/10 bg-black/25 p-5 shadow-[0_0_40px_rgba(0,0,0,0.55)] backdrop-blur-xl">
              <h3 className="text-lg font-medium text-white">{detail.name}</h3>
              <p className="mt-1 text-xs text-zinc-500">{detail.slug}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {requireOwner({ role: actorRole }) ? (
                  <>
          <input
                      value={transferTo}
                      onChange={(e) => setTransferTo(e.target.value)}
                      placeholder="User id · transfer ownership"
                      className="min-w-[200px] flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        const id = transferTo.trim();
                        if (!id) return;
                        void patchSpace({ transferOwnershipToUserId: id });
                        setTransferTo("");
                      }}
                    >
                      Transfer
                    </Button>
                  </>
                ) : null}
                <input
                  value={addMemberId}
                  onChange={(e) => setAddMemberId(e.target.value)}
                  placeholder="User id to invite"
                  className="min-w-[200px] flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
                />
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    const id = addMemberId.trim();
                    if (!id) return;
                    void patchSpace({ addMemberUserId: id });
                    setAddMemberId("");
                  }}
                >
                  Add member
                </Button>
              </div>
              <div className="mt-6 space-y-2">
                <p className="text-[11px] uppercase tracking-widest text-zinc-500">Members</p>
                {detail.members.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-black/30 px-3 py-2"
                  >
                    <span className="text-sm text-zinc-200">
                      {m.user.displayName}{" "}
                      <span className="text-zinc-500">@{m.user.username}</span>
                    </span>
                    <div className="flex gap-2">
                      {m.role === "OWNER" ? (
                        <span className="rounded-lg border border-phantom-violet/40 px-2 py-1 text-[10px] uppercase tracking-widest text-phantom-violet-soft">
                          owner
                        </span>
                      ) : (
                        <select
                          value={m.role}
                          className="rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-[11px] text-white"
                          onChange={(e) => {
                            void patchSpace({
                              setMemberRole: { userId: m.userId, role: e.target.value as UserRole },
                            });
                          }}
                        >
                          <option value="GUEST">guest</option>
                          <option value="MEMBER">member</option>
                          <option value="ADMIN">admin</option>
                        </select>
                      )}
                      <button
                        type="button"
                        className="text-[10px] uppercase tracking-wider text-phantom-danger hover:underline"
                        onClick={() => {
                          if (!confirm("Remove from space?")) return;
                          void patchSpace({ removeMemberUserId: m.userId });
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <ChannelManager
              spaceId={detail.id}
              textChannels={detail.textChannels}
              voiceChannels={detail.voiceChannels}
              onChanged={() => selected && void loadDetail(selected)}
            />
          </>
        )}
      </div>
    </div>
  );
}
