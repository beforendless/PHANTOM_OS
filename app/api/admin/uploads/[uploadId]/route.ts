import { errJson, okJson } from "@/lib/api-result";
import { getAdminActor } from "@/lib/admin-api";
import { writeAuditLog } from "@/lib/audit-log";
import { emitAdminRealtime } from "@/lib/admin-realtime";
import { prisma } from "@/lib/prisma";
import { deleteVaultAbsolute, resolveVaultAbs } from "@/lib/vault-storage";

export const runtime = "nodejs";

export async function PATCH(req: Request, ctx: { params: Promise<{ uploadId: string }> }) {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const { user: actor } = gate;
  const { uploadId } = await ctx.params;

  let body: { accessRevoked?: boolean };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return errJson("INVALID_BODY", "Invalid JSON", 400);
  }
  if (typeof body.accessRevoked !== "boolean") {
    return errJson("INVALID_BODY", "accessRevoked boolean required", 400);
  }

  const row = await prisma.upload.update({
    where: { id: uploadId },
    data: { accessRevoked: body.accessRevoked },
    include: {
      channel: { select: { spaceId: true } },
    },
  });

  await writeAuditLog({
    actorId: actor.id,
    action: body.accessRevoked ? "UPLOAD_REVOKE" : "UPLOAD_RESTORE",
    targetType: "UPLOAD",
    targetId: uploadId,
  });

  emitAdminRealtime("admin:channel-updated", {
    spaceId: row.channel.spaceId,
    kind: "upload-access",
    uploadId,
  });

  return okJson({
    upload: {
      id: row.id,
      accessRevoked: row.accessRevoked,
    },
  });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ uploadId: string }> }) {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const { user: actor } = gate;
  const { uploadId } = await ctx.params;

  const row = await prisma.upload.findUnique({
    where: { id: uploadId },
    include: { channel: { select: { spaceId: true } } },
  });
  if (!row) return errJson("NOT_FOUND", "Not found", 404);

  const abs = resolveVaultAbs(row.path);
  await prisma.upload.delete({ where: { id: row.id } });
  await deleteVaultAbsolute(abs).catch(() => undefined);

  await writeAuditLog({
    actorId: actor.id,
    action: "UPLOAD_DELETE",
    targetType: "UPLOAD",
    targetId: uploadId,
    metadata: { mimeType: row.mimeType, size: row.size },
  });

  emitAdminRealtime("admin:channel-updated", {
    spaceId: row.channel.spaceId,
    kind: "upload-deleted",
    uploadId,
  });

  return new Response(null, { status: 204 });
}
