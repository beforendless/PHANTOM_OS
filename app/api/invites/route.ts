import { errJson, okJson } from "@/lib/api-result";
import { getCurrentUser } from "@/lib/auth";
import { createUniqueInviteCode } from "@/lib/invite-code";
import { canIssuePlatformInvites } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !canIssuePlatformInvites(user.role)) {
    return errJson("FORBIDDEN", "Not allowed", 403);
  }
  const rows = await prisma.inviteCode.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      createdBy: {
        select: { id: true, displayName: true, username: true },
      },
    },
  });
  const data = rows.map((r) => ({
    id: r.id,
    code: r.code,
    maxUses: r.maxUses,
    currentUses: r.currentUses,
    revoked: r.revoked,
    expiresAt: r.expiresAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
    createdBy: r.createdBy
      ? { id: r.createdBy.id, username: r.createdBy.username, displayName: r.createdBy.displayName }
      : null,
    spaceId: r.spaceId,
  }));
  return okJson(data);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !canIssuePlatformInvites(user.role)) {
    return errJson("FORBIDDEN", "Not allowed", 403);
  }
  try {
    const body = (await req.json()) as {
      maxUses?: number;
      expiresInDays?: number | null;
    };
    let maxUses = Number(body.maxUses);
    if (!Number.isFinite(maxUses) || maxUses < 1) maxUses = 1;
    maxUses = Math.min(999, Math.floor(maxUses));

    let expiresAt: Date | null = null;
    const daysRaw = body.expiresInDays;
    if (daysRaw !== null && daysRaw !== undefined) {
      const d = Number(daysRaw);
      if (Number.isFinite(d) && d > 0) {
        expiresAt = new Date(Date.now() + d * 86400000);
      }
    }

    const code = await createUniqueInviteCode();
    const row = await prisma.inviteCode.create({
      data: {
        code,
        maxUses,
        expiresAt,
        createdById: user.id,
        revoked: false,
      },
    });
    return okJson({
      id: row.id,
      code: row.code,
      maxUses: row.maxUses,
      currentUses: row.currentUses,
      revoked: row.revoked,
      expiresAt: row.expiresAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    });
  } catch {
    return errJson("INTERNAL", "Could not create invite", 500);
  }
}
