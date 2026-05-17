import { errJson, okJson } from "@/lib/api-result";
import { getCurrentUser } from "@/lib/auth";
import { removeAcceptedFriend } from "@/lib/friendship-service";

export async function DELETE(_req: Request, ctx: { params: Promise<{ friendId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return errJson("UNAUTHORIZED", "Authentication required", 401);
  const { friendId } = await ctx.params;
  if (!friendId) return errJson("BAD_REQUEST", "Missing friend id", 400);
  try {
    await removeAcceptedFriend(user.id, friendId);
    return okJson({ ok: true });
  } catch (e) {
    const status = typeof (e as { status?: unknown }).status === "number" ? (e as { status: number }).status : 400;
    const message = e instanceof Error ? e.message : "Failed";
    const code =
      typeof (e as { code?: unknown }).code === "string" ? (e as { code: string }).code : "FAILED";
    return errJson(code, message, status);
  }
}
