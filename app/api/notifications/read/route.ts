import { NextRequest } from "next/server";

import { okJson, errJson } from "@/lib/api-result";
import { getCurrentUser } from "@/lib/auth";
import {
  notifySocketNotificationUpdated,
  summarizeNotification,
} from "@/lib/friendship-service";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return errJson("UNAUTHORIZED", "Authentication required", 401);

  type ReadPayload = {
    notificationIds?: string[];
    notificationId?: string;
    all?: boolean;
  };

  let body: ReadPayload | null = null;
  try {
    body = (await req.json()) as ReadPayload;
  } catch {
    body = null;
  }

  const now = new Date();

  if (body?.all) {
    await prisma.notification.updateMany({
      where: { userId: user.id, readAt: null },
      data: { readAt: now },
    });
    return okJson({ ok: true });
  }

  const ids = [...(Array.isArray(body?.notificationIds) ? body!.notificationIds! : [])];
  const single =
    typeof body?.notificationId === "string" && body.notificationId ? [body.notificationId] : [];

  const unique = [...new Set([...ids, ...single].filter(Boolean))].slice(0, 240);
  if (!unique.length) return errJson("BAD_REQUEST", "No notification ids", 400);

  await prisma.notification.updateMany({
    where: {
      userId: user.id,
      id: { in: unique },
    },
    data: { readAt: now },
  });

  const fresh = await prisma.notification.findMany({
    where: { userId: user.id, id: { in: unique } },
  });

  await Promise.all(
    fresh.map((n) =>
      notifySocketNotificationUpdated(user.id, { notification: summarizeNotification(n) }),
    ),
  );

  return okJson({ ok: true });
}
