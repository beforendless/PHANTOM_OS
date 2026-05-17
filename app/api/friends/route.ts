import { NextRequest } from "next/server";

import { okJson, errJson } from "@/lib/api-result";
import {
  blockUser,
  listFriends,
  sendFriendRequest,
} from "@/lib/friendship-service";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return errJson("UNAUTHORIZED", "Authentication required", 401);
  const friends = await listFriends(user.id);
  return okJson({ friends });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return errJson("UNAUTHORIZED", "Authentication required", 401);

  type Body =
    | { intent?: "request" | "block"; receiverId?: string | null; username?: string | null }
    | null;
  let body = null as Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    /* ignore */
  }
  if (!body || typeof body !== "object") {
    return errJson("BAD_REQUEST", "Invalid JSON", 400);
  }

  const intent = body.intent ?? "request";
  let targetId =
    typeof body.receiverId === "string" && body.receiverId.trim() ? body.receiverId.trim() : "";

  if (!targetId && typeof body.username === "string" && body.username.trim()) {
    const slug = body.username.trim();
    const other = await prisma.user.findUnique({
      where: { username: slug },
      select: { id: true },
    });
    targetId = other?.id ?? "";
  }

  if (!targetId) {
    return errJson("BAD_REQUEST", "Specify receiverId or username", 400);
  }

  try {
    if (intent === "block") {
      await blockUser(user.id, targetId);
      return okJson({ ok: true });
    }

    await sendFriendRequest(user.id, targetId);
    return okJson({ ok: true });
  } catch (e) {
    const code = typeof (e as { code?: unknown }).code === "string" ? (e as { code: string }).code : "FAILED";
    const status = typeof (e as { status?: unknown }).status === "number" ? (e as { status: number }).status : 400;
    const message = e instanceof Error ? e.message : "Friend action failed";
    return errJson(code, message, status);
  }
}
