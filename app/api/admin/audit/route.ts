import { okJson } from "@/lib/api-result";
import { getAdminActor } from "@/lib/admin-api";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const url = new URL(req.url);
  const take = Math.min(Number(url.searchParams.get("take") ?? 80), 200) || 80;
  const cursor = url.searchParams.get("cursor");

  const rows = await prisma.auditLog.findMany({
    take: take + 1,
    ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    orderBy: { createdAt: "desc" },
    include: {
      actor: { select: { id: true, username: true, displayName: true, role: true } },
    },
  });

  let nextCursor: string | null = null;
  const slice = rows.slice(0, take);
  if (rows.length > take) {
    nextCursor = slice[slice.length - 1]?.id ?? null;
  }

  return okJson({
    entries: slice.map((e) => ({
      id: e.id,
      action: e.action,
      targetType: e.targetType,
      targetId: e.targetId,
      metadata: e.metadata,
      createdAt: e.createdAt.toISOString(),
      actor: e.actor,
    })),
    nextCursor,
  });
}
