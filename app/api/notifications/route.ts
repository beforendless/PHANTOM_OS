import { NextRequest } from "next/server";

import { okJson, errJson } from "@/lib/api-result";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { summarizeNotification } from "@/lib/friendship-service";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return errJson("UNAUTHORIZED", "Authentication required", 401);

  const take = Math.min(Number(req.nextUrl.searchParams.get("limit") ?? "40") || 40, 120);

  const rows = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take,
  });

  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, readAt: null },
  });

  return okJson({
    notifications: rows.map(summarizeNotification),
    unreadCount,
  });
}
