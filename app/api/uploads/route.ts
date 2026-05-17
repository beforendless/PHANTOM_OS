import { getCurrentUser } from "@/lib/auth";
import { errJson, okJson } from "@/lib/api-result";
import { ChatAccessError, requireChannelMember } from "@/lib/chat-access";
import { vaultStageBlob } from "@/lib/vault-web-upload";

export const runtime = "nodejs";

function mapChatErr(e: unknown) {
  if (e instanceof ChatAccessError) {
    return errJson(e.code, e.message, e.status);
  }
  return errJson("INTERNAL", "Internal error", 500);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return errJson("UNAUTHORIZED", "Authentication required", 401);
  }

  try {
    const formData = await req.formData();
    const channelRaw = formData.get("channelId");
    const fileEntry = formData.get("file");

    const channelId = typeof channelRaw === "string" ? channelRaw.trim() : "";
    if (!channelId) {
      return errJson("INVALID_BODY", "channelId required", 400);
    }
    await requireChannelMember(user.id, channelId);

    if (!(fileEntry instanceof File)) {
      return errJson("INVALID_BODY", "file required", 400);
    }

    const row = await vaultStageBlob({ userId: user.id, channelId, file: fileEntry });

    return okJson({
      id: row.id,
      originalName: row.originalName,
      mimeType: row.mimeType,
      size: row.size,
      channelId,
      createdAt: row.createdAt.toISOString(),
    });
  } catch (e) {
    const any = e as { code?: string; status?: number; message?: string };
    if (any.code === "INVALID_FILE") {
      return errJson("INVALID_FILE", any.message ?? "Invalid file", any.status ?? 400);
    }
    const msg = e instanceof Error ? e.message : "";
    if (msg === "TOO_LARGE" || (e as RangeError)?.message === "TOO_LARGE") {
      return errJson("LIMIT", "Payload too large", 413);
    }
    return mapChatErr(e);
  }
}
