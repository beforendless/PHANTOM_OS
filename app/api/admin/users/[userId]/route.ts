import type { Prisma, UserAccountStatus, UserRole } from "@prisma/client";

import { errJson, okJson } from "@/lib/api-result";
import { getAdminActor } from "@/lib/admin-api";
import { writeAuditLog } from "@/lib/audit-log";
import { emitAdminRealtime, emitUserRealtime } from "@/lib/admin-realtime";
import {
  validateActorCanModerateUser,
  validatePlatformRoleAssignment,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, ctx: { params: Promise<{ userId: string }> }) {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const { userId } = await ctx.params;
  const row = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      displayName: true,
      email: true,
      role: true,
      status: true,
      avatarUrl: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { sessions: true } },
      spaceMembers: {
        select: {
          role: true,
          joinedAt: true,
          space: { select: { id: true, name: true, slug: true } },
        },
      },
    },
  });
  if (!row) return errJson("NOT_FOUND", "User not found", 404);

  return okJson({
    user: {
      id: row.id,
      username: row.username,
      displayName: row.displayName,
      email: row.email,
      role: row.role,
      status: row.status,
      avatarUrl: row.avatarUrl,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      sessionCount: row._count.sessions,
      spaces: row.spaceMembers.map((m) => ({
        spaceId: m.space.id,
        name: m.space.name,
        slug: m.space.slug,
        role: m.role,
        joinedAt: m.joinedAt.toISOString(),
      })),
    },
  });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ userId: string }> }) {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const { user: actor } = gate;
  const { userId: targetId } = await ctx.params;

  if (targetId === actor.id) {
    return errJson("INVALID_BODY", "Cannot change your own account here", 400);
  }

  let body: {
    role?: UserRole;
    status?: UserAccountStatus;
    clearSessions?: boolean;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return errJson("INVALID_BODY", "Invalid JSON", 400);
  }

  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) return errJson("NOT_FOUND", "User not found", 404);

  const hasRole = body.role !== undefined;
  const hasStatus = body.status !== undefined;
  const clearSessions = body.clearSessions === true;

  if (!hasRole && !hasStatus && !clearSessions) {
    return errJson("INVALID_BODY", "No changes requested", 400);
  }

  if (hasRole) {
    const err = validatePlatformRoleAssignment(actor.role, target.role, body.role!);
    if (err) return errJson("FORBIDDEN", err, 403);
  }

  if (hasStatus) {
    const err = validateActorCanModerateUser(actor.role, target.role);
    if (err) return errJson("FORBIDDEN", err, 403);
    if (body.status !== "ACTIVE" && body.status !== "SUSPENDED") {
      return errJson("INVALID_BODY", "Invalid status", 400);
    }
  }

  if (clearSessions) {
    const err = validateActorCanModerateUser(actor.role, target.role);
    if (err) return errJson("FORBIDDEN", err, 403);
  }

  const data: Prisma.UserUpdateInput = {};
  if (hasRole) data.role = body.role!;
  if (hasStatus) data.status = body.status!;

  if (Object.keys(data).length) {
    await prisma.user.update({ where: { id: targetId }, data });
  }

  if (clearSessions || (hasStatus && body.status === "SUSPENDED")) {
    await prisma.session.deleteMany({ where: { userId: targetId } });
  }

  if (hasRole) {
    await writeAuditLog({
      actorId: actor.id,
      action: "USER_ROLE_CHANGE",
      targetType: "USER",
      targetId,
      metadata: { from: target.role, to: body.role },
    });
    emitAdminRealtime("admin:role-updated", { userId: targetId, role: body.role });
    emitAdminRealtime("admin:user-updated", { userId: targetId });
    emitUserRealtime(targetId, "admin:role-updated", { userId: targetId, role: body.role });
  }

  if (hasStatus) {
    await writeAuditLog({
      actorId: actor.id,
      action: body.status === "SUSPENDED" ? "USER_SUSPEND" : "USER_ENABLE",
      targetType: "USER",
      targetId,
    });
    emitAdminRealtime("admin:user-updated", { userId: targetId, status: body.status });
    if (body.status === "SUSPENDED") {
      emitUserRealtime(targetId, "admin:user-disabled", { userId: targetId });
      emitAdminRealtime("admin:user-disabled", { userId: targetId });
    }
  }

  if (clearSessions) {
    await writeAuditLog({
      actorId: actor.id,
      action: "USER_SESSIONS_CLEARED",
      targetType: "USER",
      targetId,
    });
    emitAdminRealtime("admin:user-updated", { userId: targetId });
  }

  const next = await prisma.user.findUnique({
    where: { id: targetId },
    select: {
      id: true,
      username: true,
      displayName: true,
      email: true,
      role: true,
      status: true,
      avatarUrl: true,
      createdAt: true,
      _count: { select: { sessions: true } },
    },
  });

  return okJson({
    user: next && {
      id: next.id,
      username: next.username,
      displayName: next.displayName,
      email: next.email,
      role: next.role,
      status: next.status,
      avatarUrl: next.avatarUrl,
      createdAt: next.createdAt.toISOString(),
      sessionCount: next._count.sessions,
    },
  });
}
