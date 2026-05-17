import { errJson, okJson } from "@/lib/api-result";
import { writeAuditLog } from "@/lib/audit-log";
import { getCurrentUser } from "@/lib/auth";
import { emitAdminRealtime } from "@/lib/admin-realtime";
import { canIssuePlatformInvites } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request, ctx: { params: Promise<{ inviteId: string }> }) {
  const user = await getCurrentUser();
  if (!user || !canIssuePlatformInvites(user.role)) {
    return errJson("FORBIDDEN", "Not allowed", 403);
  }
  try {
    const { inviteId } = await ctx.params;
    const body = (await req.json()) as { revoked?: boolean };
    if (typeof body.revoked !== "boolean") {
      return errJson("INVALID_BODY", "revoked boolean required", 400);
    }
    const row = await prisma.inviteCode.findUnique({ where: { id: inviteId } });
    if (!row) return errJson("NOT_FOUND", "Not found", 404);

    const updated = await prisma.inviteCode.update({
      where: { id: row.id },
      data: { revoked: body.revoked },
    });
    await writeAuditLog({
      actorId: user.id,
      action: body.revoked ? "INVITE_REVOKE" : "INVITE_RESTORE",
      targetType: "INVITE",
      targetId: row.id,
    });
    emitAdminRealtime("admin:channel-updated", {
      kind: "invite",
      inviteId: row.id,
      revoked: body.revoked,
    });
    return okJson({
      id: updated.id,
      revoked: updated.revoked,
      code: updated.code,
      maxUses: updated.maxUses,
      currentUses: updated.currentUses,
      expiresAt: updated.expiresAt?.toISOString() ?? null,
    });
  } catch {
    return errJson("INTERNAL", "Update failed", 500);
  }
}
