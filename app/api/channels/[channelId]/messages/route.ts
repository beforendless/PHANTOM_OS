import { getCurrentUser } from "@/lib/auth";
import { errJson, okJson } from "@/lib/api-result";
import { ChatAccessError, requireChannelMember } from "@/lib/chat-access";
import { createChatMessage, fetchRecentMessages, serializeChatMessagePayload } from "@/lib/chat-actions";
import { socketBroadcast } from "@/lib/socket-internal";

function mapErr(e: unknown) {
  if (e instanceof ChatAccessError) {
    return errJson(e.code, e.message, e.status);
  }
  if (e instanceof Error && "status" in e && typeof (e as { status: unknown }).status === "number") {
    const er = e as Error & { status: number; code?: string };
    return errJson(String(er.code ?? "ERROR"), er.message, er.status);
  }
  return errJson("INTERNAL", "Internal error", 500);
}

export async function GET(_req: Request, ctx: { params: Promise<{ channelId: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return errJson("UNAUTHORIZED", "Authentication required", 401);
  }

  try {
    const { channelId } = await ctx.params;
    await requireChannelMember(user.id, channelId);
    const messages = await fetchRecentMessages(channelId, 50);
    return okJson(messages);
  } catch (e) {
    return mapErr(e);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ channelId: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return errJson("UNAUTHORIZED", "Authentication required", 401);
  }

  try {
    const { channelId } = await ctx.params;
    const { spaceId } = await requireChannelMember(user.id, channelId);
    const body = (await req.json()) as {
      content?: string;
      replyToId?: string | null;
      uploadIds?: string[];
    };
    if (typeof body.content !== "string") {
      return errJson("INVALID_BODY", "content required", 400);
    }

    const uploadIds = Array.isArray(body.uploadIds)
      ? body.uploadIds.filter((x): x is string => typeof x === "string" && Boolean(x.trim())).slice(0, 14)
      : [];
    if (!body.content.trim() && uploadIds.length === 0) {
      return errJson("EMPTY", "Message cannot be empty", 400);
    }
    const { message, unreadUserIds } = await createChatMessage({
      channelId,
      spaceId,
      authorId: user.id,
      content: body.content,
      replyToId: body.replyToId ?? undefined,
      uploadIds,
    });

    await socketBroadcast({
      room: `channel:${channelId}`,
      event: "message:new",
      payload: { message: serializeChatMessagePayload(message) },
    });

    for (const uid of unreadUserIds) {
      await socketBroadcast({
        room: `user:${uid}`,
        event: "channel:unread",
        payload: { channelId, messageId: message.id },
      });
    }

    return okJson(serializeChatMessagePayload(message));
  } catch (e) {
    return mapErr(e);
  }
}
