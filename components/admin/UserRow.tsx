"use client";

import type { UserAccountStatus, UserRole } from "@prisma/client";
import clsx from "clsx";

import { Button } from "@/components/ui/Button";

import { RoleBadge } from "./RoleBadge";

export type AdminUserRow = {
  id: string;
  username: string;
  displayName: string;
  email: string | null;
  role: UserRole;
  status: UserAccountStatus;
  createdAt: string;
  sessionCount: number;
};

export function UserRow({
  user,
  actorRole,
  onUpdated,
}: {
  user: AdminUserRow;
  actorRole: UserRole;
  onUpdated: () => void;
}) {
  async function patch(body: Record<string, unknown>) {
    const res = await fetch(`/api/admin/users/${user.id}`, {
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
    onUpdated();
  }

  const canEdit =
    actorRole === "OWNER" ||
    (actorRole === "ADMIN" && user.role !== "OWNER" && user.role !== "ADMIN");

  return (
    <tr className="border-b border-white/5 text-left text-sm text-zinc-200">
      <td className="py-3 pr-4 align-middle">
        <p className="font-medium text-white">{user.displayName}</p>
        <p className="text-[11px] text-zinc-500">@{user.username}</p>
      </td>
      <td className="py-3 pr-4 align-middle">
        <RoleBadge role={user.role} />
      </td>
      <td className="py-3 pr-4 align-middle">
        <span
          className={clsx(
            "text-[11px] uppercase tracking-wider",
            user.status === "ACTIVE" ? "text-phantom-signal" : "text-phantom-danger",
          )}
        >
          {user.status.toLowerCase()}
        </span>
      </td>
      <td className="py-3 pr-4 align-middle text-[11px] text-zinc-500">{user.sessionCount} sess</td>
      <td className="py-3 align-middle">
        {canEdit ? (
          <div className="flex flex-wrap gap-2">
            <select
              className="rounded-xl border border-white/10 bg-black/40 px-2 py-1 text-[11px] text-zinc-200"
              value={user.role}
              onChange={(e) => {
                void patch({ role: e.target.value as UserRole });
              }}
            >
              <option value="GUEST">guest</option>
              <option value="MEMBER">member</option>
              {actorRole === "OWNER" ? <option value="ADMIN">admin</option> : null}
              {actorRole === "OWNER" ? <option value="OWNER">owner</option> : null}
            </select>
            <Button
              type="button"
              variant="ghost"
              className="!py-1 !text-[10px]"
              onClick={() =>
                void patch({ status: user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" })
              }
            >
              {user.status === "ACTIVE" ? "Suspend" : "Enable"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="!py-1 !text-[10px]"
              onClick={() => void patch({ clearSessions: true })}
            >
              Sessions
            </Button>
          </div>
        ) : (
          <span className="text-[11px] text-zinc-600">locked</span>
        )}
      </td>
    </tr>
  );
}
