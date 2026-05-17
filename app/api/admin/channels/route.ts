import { errJson, okJson } from "@/lib/api-result";
import { getAdminActor } from "@/lib/admin-api";
import { writeAuditLog } from "@/lib/audit-log";
import { emitAdminRealtime } from "@/lib/admin-realtime";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const { user: actor } = gate;
  let body: { spaceId?: string; kind?: "text" | "voice"; name?: string; description?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return errJson("INVALID_BODY", "Invalid JSON", 400);
  }

  const spaceId = typeof body.spaceId === "string" ? body.spaceId.trim() : "";
  const kind = body.kind;
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  if (!spaceId || !name || (kind !== "text" && kind !== "voice")) {
    return errJson("INVALID_BODY", "spaceId, kind (text|voice), name required", 400);
  }

  const space = await prisma.space.findUnique({ where: { id: spaceId }, select: { id: true } });
  if (!space) return errJson("NOT_FOUND", "Space not found", 404);

  if (kind === "text") {
    const max = await prisma.textChannel.aggregate({
      where: { spaceId },
      _max: { position: true },
    });
    const position = (max._max.position ?? -1) + 1;
    const ch = await prisma.textChannel.create({
      data: {
        spaceId,
        name,
        description: typeof body.description === "string" ? body.description.trim().slice(0, 500) : undefined,
        position,
      },
    });
    await writeAuditLog({
      actorId: actor.id,
      action: "CHANNEL_CREATE_TEXT",
      targetType: "CHANNEL",
      targetId: ch.id,
      metadata: { spaceId, name: ch.name },
    });
    emitAdminRealtime("admin:channel-updated", {
      spaceId,
      channelId: ch.id,
      kind: "text",
      action: "create",
    });
    return okJson({ channel: ch });
  }

  const max = await prisma.voiceChannel.aggregate({
    where: { spaceId },
    _max: { position: true },
  });
  const position = (max._max.position ?? -1) + 1;
  const ch = await prisma.voiceChannel.create({
    data: { spaceId, name, position },
  });
  await writeAuditLog({
    actorId: actor.id,
    action: "CHANNEL_CREATE_VOICE",
    targetType: "CHANNEL",
    targetId: ch.id,
    metadata: { spaceId, name: ch.name },
  });
  emitAdminRealtime("admin:channel-updated", {
    spaceId,
    channelId: ch.id,
    kind: "voice",
    action: "create",
  });
  return okJson({ channel: ch });
}
