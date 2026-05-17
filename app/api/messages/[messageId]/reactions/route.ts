import { getCurrentUser } from "@/lib/auth";
import { errJson, okJson } from "@/lib/api-result";
import { ChatAccessError } from "@/lib/chat-access";
import { toggleReaction } from "@/lib/chat-actions";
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

export async function POST(req: Request, ctx: { params: Promise<{ messageId: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return errJson("UNAUTHORIZED", "Authentication required", 401);
  }

  try {
    const { messageId } = await ctx.params;
    const body = (await req.json()) as { emoji?: string };
    if (typeof body.emoji !== "string") {
      return errJson("INVALID_BODY", "emoji required", 400);
    }

    const result = await toggleReaction({
      messageId,
      userId: user.id,
      emoji: body.emoji,
    });

    await socketBroadcast({
      room: `channel:${result.channelId}`,
      event: "reaction:updated",
      payload: { messageId: result.messageId, reactions: result.reactions },
    });

    return okJson(result);
  } catch (e) {
    return mapErr(e);
  }
}
