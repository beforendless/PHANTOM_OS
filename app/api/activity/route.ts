import { NextRequest } from "next/server";

import { okJson, errJson } from "@/lib/api-result";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { blockedBetween } from "@/lib/friendship-service";

const TYPE_MAX = 96;
const STATUS_MAX = 48;

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return errJson("UNAUTHORIZED", "Authentication required", 401);

  const subjectRaw = typeof req.nextUrl.searchParams.get("subject") === "string" ? req.nextUrl.searchParams.get("subject")!.trim() : "";

  const targetUserId = subjectRaw === "" ? user.id : subjectRaw;
  if (targetUserId === user.id) {
    const current =
      (await prisma.activity.findUnique({ where: { userId: user.id } }).catch(() => null)) ?? null;
    return okJson({ activity: current, feed: current ? [current] : [] });
  }

  const okFriends =
    !(await blockedBetween(user.id, targetUserId)) &&
    Boolean(
      await prisma.friendship.findFirst({
        where: {
          status: "ACCEPTED",
          OR: [
            { requesterId: user.id, receiverId: targetUserId },
            { requesterId: targetUserId, receiverId: user.id },
          ],
        },
        select: { id: true },
      }),
    );
  if (!okFriends) return errJson("FORBIDDEN", "Cannot load activity for this operator", 403);

  const feed = await prisma.activity.findMany({
    where: { userId: targetUserId },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  const current = feed[0] ?? null;
  return okJson({ activity: current, feed });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return errJson("UNAUTHORIZED", "Authentication required", 401);

  let body: { type?: unknown; status?: unknown; metadata?: unknown } | null = null;
  try {
    body = await req.json();
  } catch {
    body = null;
  }

  const typeRaw = typeof body?.type === "string" ? body!.type!.trim().slice(0, TYPE_MAX) : "";
  if (!typeRaw) return errJson("BAD_REQUEST", "type required", 400);

  const statusRaw =
    typeof body?.status === "string"
      ? body.status.trim().slice(0, STATUS_MAX)
      : "ACTIVE";

  const metadata =
    body?.metadata !== undefined && typeof body.metadata === "object" && body.metadata !== null
      ? (body.metadata as object)
      : undefined;

  const saved = await prisma.activity.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      type: typeRaw,
      status: statusRaw,
      ...(metadata !== undefined ? { metadata } : {}),
    },
    update: {
      type: typeRaw,
      status: statusRaw,
      ...(metadata !== undefined ? { metadata } : {}),
    },
  });

  return okJson({ activity: saved });
}
