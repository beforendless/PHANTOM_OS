import { NextRequest } from "next/server";

import { okJson, errJson } from "@/lib/api-result";
import { acceptFriendship, declineFriendship, listIncomingRequests, listOutgoingRequests } from "@/lib/friendship-service";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return errJson("UNAUTHORIZED", "Authentication required", 401);
  const [incoming, outgoing] = await Promise.all([
    listIncomingRequests(user.id),
    listOutgoingRequests(user.id),
  ]);
  return okJson({ incoming, outgoing });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return errJson("UNAUTHORIZED", "Authentication required", 401);
  let body: { friendshipId?: string | null; action?: string | null } | null = null;
  try {
    body = (await req.json()) as { friendshipId?: string | null; action?: string | null };
  } catch {
    body = null;
  }
  if (!body?.friendshipId || typeof body.friendshipId !== "string") {
    return errJson("BAD_REQUEST", "friendshipId required", 400);
  }
  const action = typeof body.action === "string" ? body.action.trim().toLowerCase() : "";
  if (!action) return errJson("BAD_REQUEST", "action required", 400);

  try {
    if (action === "accept") {
      await acceptFriendship(user.id, body.friendshipId);
      return okJson({ ok: true });
    }
    if (action === "decline") {
      await declineFriendship(user.id, body.friendshipId);
      return okJson({ ok: true });
    }
    return errJson("BAD_REQUEST", "Unknown action", 400);
  } catch (e) {
    const code = typeof (e as { code?: unknown }).code === "string" ? (e as { code: string }).code : "FAILED";
    const status = typeof (e as { status?: unknown }).status === "number" ? (e as { status: number }).status : 400;
    const message = e instanceof Error ? e.message : "Request failed";
    return errJson(code, message, status);
  }
}
