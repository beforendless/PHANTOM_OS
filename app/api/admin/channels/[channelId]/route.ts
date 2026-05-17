import { errJson, okJson } from "@/lib/api-result";
import { getAdminActor } from "@/lib/admin-api";
import { writeAuditLog } from "@/lib/audit-log";
import { emitAdminRealtime } from "@/lib/admin-realtime";
import { prisma } from "@/lib/prisma";

async function findChannel(channelId: string) {
  const text = await prisma.textChannel.findUnique({
    where: { id: channelId },
    include: { space: { select: { id: true } } },
  });
  if (text) return { kind: "text" as const, row: text };
  const voice = await prisma.voiceChannel.findUnique({
    where: { id: channelId },
    include: { space: { select: { id: true } } },
  });
  if (voice) return { kind: "voice" as const, row: voice };
  return null;
}

export async function PATCH(req: Request, ctx: { params: Promise<{ channelId: string }> }) {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const { user: actor } = gate;
  const { channelId } = await ctx.params;

  let body: {
    name?: string;
    archived?: boolean;
    position?: number;
    description?: string | null;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return errJson("INVALID_BODY", "Invalid JSON", 400);
  }

  const found = await findChannel(channelId);
  if (!found) return errJson("NOT_FOUND", "Channel not found", 404);

  const spaceId = found.row.space.id;

  if (found.kind === "text") {
    const data: { name?: string; archived?: boolean; position?: number; description?: string | null } = {};
    if (typeof body.name === "string") data.name = body.name.trim().slice(0, 80);
    if (typeof body.archived === "boolean") data.archived = body.archived;
    if (typeof body.position === "number" && Number.isFinite(body.position)) {
      data.position = Math.max(0, Math.floor(body.position));
    }
    if (body.description !== undefined) {
      data.description =
        typeof body.description === "string" ? body.description.trim().slice(0, 500) : null;
    }
    if (!Object.keys(data).length) return errJson("INVALID_BODY", "No changes", 400);

    const ch = await prisma.textChannel.update({
      where: { id: channelId },
      data,
    });
    await writeAuditLog({
      actorId: actor.id,
      action: "CHANNEL_UPDATE_TEXT",
      targetType: "CHANNEL",
      targetId: channelId,
      metadata: { spaceId, fields: Object.keys(data) },
    });
    emitAdminRealtime("admin:channel-updated", {
      spaceId,
      channelId,
      kind: "text",
      action: "update",
    });
    return okJson({ channel: ch });
  }

  const data: { name?: string; archived?: boolean; position?: number } = {};
  if (typeof body.name === "string") data.name = body.name.trim().slice(0, 80);
  if (typeof body.archived === "boolean") data.archived = body.archived;
  if (typeof body.position === "number" && Number.isFinite(body.position)) {
    data.position = Math.max(0, Math.floor(body.position));
  }
  if (!Object.keys(data).length) return errJson("INVALID_BODY", "No changes", 400);

  const ch = await prisma.voiceChannel.update({
    where: { id: channelId },
    data,
  });
  await writeAuditLog({
    actorId: actor.id,
    action: "CHANNEL_UPDATE_VOICE",
    targetType: "CHANNEL",
    targetId: channelId,
    metadata: { spaceId, fields: Object.keys(data) },
  });
  emitAdminRealtime("admin:channel-updated", {
    spaceId,
    channelId,
    kind: "voice",
    action: "update",
  });
  return okJson({ channel: ch });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ channelId: string }> }) {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const { user: actor } = gate;
  const { channelId } = await ctx.params;

  const found = await findChannel(channelId);
  if (!found) return errJson("NOT_FOUND", "Channel not found", 404);

  const spaceId = found.row.space.id;

  if (found.kind === "text") {
    await prisma.textChannel.delete({ where: { id: channelId } });
  } else {
    await prisma.voiceChannel.delete({ where: { id: channelId } });
  }

  await writeAuditLog({
    actorId: actor.id,
    action: "CHANNEL_DELETE",
    targetType: "CHANNEL",
    targetId: channelId,
    metadata: { spaceId, kind: found.kind },
  });

  emitAdminRealtime("admin:channel-updated", {
    spaceId,
    channelId,
    kind: found.kind,
    action: "delete",
  });

  return new Response(null, { status: 204 });
}
