import type { Prisma } from "@prisma/client";

import { okJson } from "@/lib/api-result";
import { getAdminActor } from "@/lib/admin-api";
import { prisma } from "@/lib/prisma";

const takeDefault = 40;

export async function GET(req: Request) {
  const gate = await getAdminActor();
  if (!gate.ok) return gate.res;

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const take = Math.min(Number(url.searchParams.get("take") ?? takeDefault), 100) || takeDefault;
  const cursor = url.searchParams.get("cursor");

  const where: Prisma.UserWhereInput =
    q.length === 0
      ? {}
      : {
          OR: [
            { username: { contains: q, mode: "insensitive" } },
            { displayName: { contains: q, mode: "insensitive" } },
          ],
        };

  const total = await prisma.user.count({ where });

  const rows = await prisma.user.findMany({
    where,
    take: take + 1,
    ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    orderBy: { createdAt: "desc" },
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

  let nextCursor: string | null = null;
  const slice = rows.slice(0, take);
  if (rows.length > take) {
    nextCursor = slice[slice.length - 1]?.id ?? null;
  }

  return okJson({
    users: slice.map((u) => ({
      id: u.id,
      username: u.username,
      displayName: u.displayName,
      email: u.email,
      role: u.role,
      status: u.status,
      avatarUrl: u.avatarUrl,
      createdAt: u.createdAt.toISOString(),
      sessionCount: u._count.sessions,
    })),
    nextCursor,
    total,
  });
}
