import type { UserRole } from "@prisma/client";

import { errJson, okJson } from "@/lib/api-result";
import { getAdminActor } from "@/lib/admin-api";
import { writeAuditLog } from "@/lib/audit-log";
import { emitAdminRealtime } from "@/lib/admin-realtime";
import { requireOwner, validateActorCanModerateUser } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, ctx: { params: Promise<{ spaceId: string }> }) {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const { spaceId } = await ctx.params;
  const space = await prisma.space.findUnique({
    where: { id: spaceId },
    include: {
      members: {
        include: {
          user: {
            select: { id: true, username: true, displayName: true, role: true, status: true },
          },
        },
      },
      textChannels: { orderBy: { position: "asc" } },
      voiceChannels: { orderBy: { position: "asc" } },
    },
  });
  if (!space) return errJson("NOT_FOUND", "Space not found", 404);

  return okJson({ space });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ spaceId: string }> }) {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const { user: actor } = gate;
  const { spaceId } = await ctx.params;

  let body: {
    name?: string;
    slug?: string;
    iconUrl?: string | null;
    addMemberUserId?: string;
    addMemberRole?: UserRole;
    removeMemberUserId?: string;
    setMemberRole?: { userId: string; role: UserRole };
    transferOwnershipToUserId?: string;
  };

  try {
    body = (await req.json()) as typeof body;
  } catch {
    return errJson("INVALID_BODY", "Invalid JSON", 400);
  }

  const space = await prisma.space.findUnique({
    where: { id: spaceId },
    include: { members: true },
  });
  if (!space) return errJson("NOT_FOUND", "Space not found", 404);

  if (body.transferOwnershipToUserId) {
    if (!requireOwner(actor)) {
      return errJson("FORBIDDEN", "Only the platform owner may transfer space ownership", 403);
    }
    const targetId = body.transferOwnershipToUserId.trim();
    const targetMem = space.members.find((m) => m.userId === targetId);
    if (!targetMem) return errJson("NOT_FOUND", "Member not in space", 404);
    const prevOwner = space.members.find((m) => m.role === "OWNER");

    await prisma.$transaction([
      ...(prevOwner
        ? [
            prisma.spaceMember.update({
              where: { id: prevOwner.id },
              data: { role: "ADMIN" },
            }),
          ]
        : []),
      prisma.spaceMember.update({
        where: { spaceId_userId: { spaceId, userId: targetId } },
        data: { role: "OWNER" },
      }),
    ]);

    await writeAuditLog({
      actorId: actor.id,
      action: "SPACE_OWNERSHIP_TRANSFER",
      targetType: "SPACE",
      targetId: spaceId,
      metadata: { toUserId: targetId },
    });
    emitAdminRealtime("admin:channel-updated", { spaceId, kind: "ownership-transfer" });
  }

  if (body.name !== undefined || body.slug !== undefined || body.iconUrl !== undefined) {
    const name =
      typeof body.name === "string" ? body.name.trim().slice(0, 80) : undefined;
    let slug =
      typeof body.slug === "string" ? body.slug.trim().toLowerCase().slice(0, 64) : undefined;
    if (slug === "") slug = undefined;
    if (name === "") return errJson("INVALID_BODY", "Invalid name", 400);

    let nextSlug = slug;
    if (slug) {
      let uniqueSlug = slug;
      for (let n = 0; n < 20; n++) {
        const clash = await prisma.space.findFirst({
          where: { slug: uniqueSlug, NOT: { id: spaceId } },
          select: { id: true },
        });
        if (!clash) break;
        uniqueSlug = `${slug}-${n + 2}`;
      }
      nextSlug = uniqueSlug;
    }

    await prisma.space.update({
      where: { id: spaceId },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(nextSlug !== undefined ? { slug: nextSlug } : {}),
        ...(body.iconUrl !== undefined ? { iconUrl: body.iconUrl } : {}),
      },
    });
    await writeAuditLog({
      actorId: actor.id,
      action: "SPACE_UPDATE",
      targetType: "SPACE",
      targetId: spaceId,
      metadata: { name: name ?? space.name, slug: nextSlug ?? space.slug },
    });
    emitAdminRealtime("admin:channel-updated", { spaceId, kind: "space-updated" });
  }

  if (body.addMemberUserId) {
    const uid = body.addMemberUserId.trim();
    const u = await prisma.user.findUnique({ where: { id: uid } });
    if (!u) return errJson("NOT_FOUND", "User not found", 404);
    const role: UserRole = body.addMemberRole ?? "MEMBER";
    if (role === "OWNER") {
      return errJson("INVALID_BODY", "Use transfer ownership to assign owner", 400);
    }
    await prisma.spaceMember.upsert({
      where: { spaceId_userId: { spaceId, userId: uid } },
      create: { spaceId, userId: uid, role },
      update: { role },
    });
    await writeAuditLog({
      actorId: actor.id,
      action: "SPACE_MEMBER_ADD",
      targetType: "SPACE",
      targetId: spaceId,
      metadata: { userId: uid, role },
    });
    emitAdminRealtime("admin:channel-updated", { spaceId, kind: "member-added" });
  }

  if (body.removeMemberUserId) {
    const uid = body.removeMemberUserId.trim();
    const mem = space.members.find((m) => m.userId === uid);
    if (!mem) return errJson("NOT_FOUND", "Member not in space", 404);
    const targetUser = await prisma.user.findUnique({
      where: { id: uid },
      select: { role: true },
    });
    const err = targetUser ? validateActorCanModerateUser(actor.role, targetUser.role) : "Forbidden";
    if (err) return errJson("FORBIDDEN", err, 403);
    if (mem.role === "OWNER") {
      const owners = space.members.filter((m) => m.role === "OWNER").length;
      if (owners <= 1) {
        return errJson("INVALID_BODY", "Transfer ownership before removing the owner", 400);
      }
    }
    await prisma.spaceMember.delete({ where: { id: mem.id } });
    await writeAuditLog({
      actorId: actor.id,
      action: "SPACE_MEMBER_REMOVE",
      targetType: "SPACE",
      targetId: spaceId,
      metadata: { userId: uid },
    });
    emitAdminRealtime("admin:channel-updated", { spaceId, kind: "member-removed" });
  }

  if (body.setMemberRole) {
    const uid = body.setMemberRole.userId.trim();
    const mem = space.members.find((m) => m.userId === uid);
    if (!mem) return errJson("NOT_FOUND", "Member not in space", 404);
    const next = body.setMemberRole.role;
    if (next === "OWNER") {
      return errJson("INVALID_BODY", "Use transfer ownership for owner role", 400);
    }
    if (mem.role === "OWNER") {
      const owners = space.members.filter((m) => m.role === "OWNER").length;
      if (owners <= 1) {
        return errJson("INVALID_BODY", "Transfer ownership before demoting the owner", 400);
      }
    }
    await prisma.spaceMember.update({
      where: { id: mem.id },
      data: { role: next },
    });
    await writeAuditLog({
      actorId: actor.id,
      action: "SPACE_MEMBER_ROLE",
      targetType: "SPACE",
      targetId: spaceId,
      metadata: { userId: uid, role: next },
    });
    emitAdminRealtime("admin:channel-updated", { spaceId, kind: "member-role" });
  }

  const nextSpace = await prisma.space.findUnique({
    where: { id: spaceId },
    include: {
      members: {
        include: {
          user: {
            select: { id: true, username: true, displayName: true, role: true, status: true },
          },
        },
      },
      textChannels: { orderBy: { position: "asc" } },
      voiceChannels: { orderBy: { position: "asc" } },
    },
  });

  return okJson({ space: nextSpace });
}
