import { getCurrentUser } from "@/lib/auth";
import { errJson, okJson } from "@/lib/api-result";
import { ChatAccessError } from "@/lib/chat-access";
import { setMessagePinned } from "@/lib/chat-actions";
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
    const body = (await req.json()) as { pinned?: boolean };
    if (typeof body.pinned !== "boolean") {
      return errJson("INVALID_BODY", "pinned boolean required", 400);
    }

    const out = await setMessagePinned({
      messageId,
      userId: user.id,
      pinned: body.pinned,
    });

    await socketBroadcast({
      room: `channel:${out.channelId}`,
      event: "message:pinned",
      payload: { messageId: out.messageId, isPinned: out.isPinned },
    });
    await socketBroadcast({
      room: `space:${out.spaceId}`,
      event: "message:pinned",
      payload: { messageId: out.messageId, isPinned: out.isPinned, channelId: out.channelId },
    });

    return okJson(out);
  } catch (e) {
    return mapErr(e);
  }
}
