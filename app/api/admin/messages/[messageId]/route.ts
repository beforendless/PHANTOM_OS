import { errJson } from "@/lib/api-result";
import { getAdminActor } from "@/lib/admin-api";
import { writeAuditLog } from "@/lib/audit-log";
import { emitAdminRealtime } from "@/lib/admin-realtime";
import { socketBroadcast } from "@/lib/socket-internal";
import { prisma } from "@/lib/prisma";

export async function DELETE(_req: Request, ctx: { params: Promise<{ messageId: string }> }) {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const { user: actor } = gate;
  const { messageId } = await ctx.params;

  const msg = await prisma.message.findUnique({
    where: { id: messageId },
    include: { channel: { select: { id: true, spaceId: true } } },
  });
  if (!msg) return errJson("NOT_FOUND", "Message not found", 404);

  const spaceId = msg.channel.spaceId;
  const channelId = msg.channel.id;

  await prisma.message.delete({ where: { id: messageId } });

  await writeAuditLog({
    actorId: actor.id,
    action: "MESSAGE_DELETE",
    targetType: "MESSAGE",
    targetId: messageId,
    metadata: { channelId, spaceId },
  });

  void socketBroadcast({
    room: `channel:${channelId}`,
    event: "message:deleted",
    payload: { messageId, channelId, spaceId },
  });
  emitAdminRealtime("admin:channel-updated", { spaceId, channelId, kind: "message-deleted" });

  return new Response(null, { status: 204 });
}
