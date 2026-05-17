"use client";

import type { UserRole } from "@prisma/client";
import { useCallback, useEffect, useState } from "react";

import { InviteManager } from "@/components/admin/InviteManager";
import { getSocket } from "@/lib/socket";

import { AdminSidebar, type AdminNav } from "./AdminSidebar";
import { AuditLogTable } from "./AuditLogTable";
import { ModerationActions } from "./ModerationActions";
import { SpaceManager } from "./SpaceManager";
import { UserTable } from "./UserTable";

type UploadRow = {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  accessRevoked: boolean;
  createdAt: string;
  uploader: { id: string; username: string; displayName: string };
};

export function AdminDashboard({ actorRole }: { actorRole: UserRole }) {
  const [tab, setTab] = useState<AdminNav>("overview");
  const [rt, setRt] = useState(0);
  const [stats, setStats] = useState({ users: 0, spaces: 0, uploads: 0 });
  const [uploads, setUploads] = useState<UploadRow[]>([]);

  const bump = useCallback(() => setRt((x) => x + 1), []);

  useEffect(() => {
    const s = getSocket();
    if (!s) return;
    s.on("admin:user-updated", bump);
    s.on("admin:channel-updated", bump);
    s.on("admin:user-disabled", bump);
    s.on("admin:role-updated", bump);
    return () => {
      s.off("admin:user-updated", bump);
      s.off("admin:channel-updated", bump);
      s.off("admin:user-disabled", bump);
      s.off("admin:role-updated", bump);
    };
  }, [bump]);

  const loadOverview = useCallback(async () => {
    const [u, sp, up] = await Promise.all([
      fetch("/api/admin/users?take=1", { credentials: "include" }),
      fetch("/api/admin/spaces", { credentials: "include" }),
      fetch("/api/admin/uploads?take=1", { credentials: "include" }),
    ]);
    const ju = (await u.json()) as { ok?: boolean; data?: { total?: number } };
    const jsp = (await sp.json()) as { ok?: boolean; data?: { spaces?: unknown[] } };
    const jup = (await up.json()) as { ok?: boolean; data?: { total?: number } };
    setStats({
      users: ju.data?.total ?? 0,
      spaces: jsp.data?.spaces?.length ?? 0,
      uploads: jup.data?.total ?? 0,
    });
  }, []);

  const loadUploads = useCallback(async () => {
    const res = await fetch("/api/admin/uploads?take=80", { credentials: "include" });
    const json = (await res.json()) as { ok?: boolean; data?: { uploads?: UploadRow[] } };
    if (json.ok && json.data?.uploads) setUploads(json.data.uploads);
  }, []);

  useEffect(() => {
    if (tab === "overview") void loadOverview();
  }, [tab, loadOverview, rt]);

  useEffect(() => {
    if (tab === "uploads") void loadUploads();
  }, [tab, loadUploads, rt]);

  async function actUpload(id: string, method: "DELETE" | "PATCH", body?: object) {
    const res = await fetch(`/api/admin/uploads/${id}`, {
      method,
      credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      window.alert(j.error?.message ?? "Failed");
      return;
    }
    bump();
    await loadUploads();
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
      <AdminSidebar active={tab} onSelect={setTab} />
      <div className="min-w-0 flex-1 space-y-8">
        {tab === "overview" ? (
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: "Operators", value: stats.users, glow: "shadow-glow" },
              { label: "Spaces", value: stats.spaces, glow: "shadow-glow-cyan" },
              { label: "Vault objects", value: stats.uploads, glow: "shadow-glow" },
            ].map((c) => (
              <div
                key={c.label}
                className={`rounded-2xl border border-white/10 bg-black/35 p-5 backdrop-blur-xl ${c.glow}`}
              >
                <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">{c.label}</p>
                <p className="mt-2 text-2xl font-semibold text-white">{c.value}</p>
              </div>
            ))}
          </div>
        ) : null}

        {tab === "users" ? <UserTable actorRole={actorRole} version={rt} /> : null}
        {tab === "spaces" ? <SpaceManager version={rt} actorRole={actorRole} /> : null}

        {tab === "uploads" ? (
          <div className="space-y-4">
            <p className="text-[10px] uppercase tracking-[0.4em] text-phantom-cyan/80">Vault index</p>
            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-black/25">
              <table className="min-w-full text-left text-sm text-zinc-200">
                <thead className="text-[10px] uppercase tracking-widest text-zinc-500">
                  <tr>
                    <th className="p-3">File</th>
                    <th className="p-3">Uploader</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Size</th>
                    <th className="p-3">Created</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {uploads.map((r) => (
                    <tr key={r.id} className="border-t border-white/5">
                      <td className="p-3 text-xs text-white">{r.originalName}</td>
                      <td className="p-3 text-xs">@{r.uploader.username}</td>
                      <td className="p-3 text-[11px] text-zinc-400">{r.mimeType}</td>
                      <td className="p-3 text-[11px]">{r.size}</td>
                      <td className="p-3 text-[11px] text-zinc-500">
                        {new Date(r.createdAt).toLocaleString()}
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="rounded-lg border border-white/10 px-2 py-1 text-[10px] uppercase tracking-wider text-zinc-300"
                            onClick={() =>
                              void actUpload(r.id, "PATCH", { accessRevoked: !r.accessRevoked })
                            }
                          >
                            {r.accessRevoked ? "Restore" : "Revoke"}
                          </button>
                          <button
                            type="button"
                            className="rounded-lg border border-phantom-danger/40 px-2 py-1 text-[10px] uppercase tracking-wider text-phantom-danger"
                            onClick={() => {
                              if (!confirm("Delete attachment from vault?")) return;
                              void actUpload(r.id, "DELETE");
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {tab === "moderation" ? <ModerationActions onDidAct={bump} /> : null}
        {tab === "invites" ? <InviteManager /> : null}
        {tab === "audit" ? <AuditLogTable version={rt} /> : null}
      </div>
    </div>
  );
}
