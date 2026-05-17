import { errJson, okJson } from "@/lib/api-result";
import { getCurrentUser } from "@/lib/auth";
import { parseAvatarUploadId } from "@/lib/avatar-url";
import { requireChannelMember } from "@/lib/chat-access";
import { prisma } from "@/lib/prisma";
import { deleteVaultAbsolute, resolveVaultAbs } from "@/lib/vault-storage";
import { vaultStageBlob } from "@/lib/vault-web-upload";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return errJson("UNAUTHORIZED", "Authentication required", 401);

  const m = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      avatarUrl: true,
      spaceMembers: {
        orderBy: { joinedAt: "asc" },
        take: 1,
        select: {
          space: {
            select: {
              textChannels: { orderBy: { position: "asc" }, take: 1, select: { id: true } },
            },
          },
        },
      },
    },
  });
  const channelId = m?.spaceMembers[0]?.space.textChannels[0]?.id;
  if (!channelId) {
    return errJson("NO_CHANNEL", "Join a workspace channel before uploading an avatar.", 422);
  }
  await requireChannelMember(user.id, channelId);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return errJson("INVALID_BODY", "Expected multipart body", 400);
  }

  const fileEntry = form.get("file");
  if (!(fileEntry instanceof File)) {
    return errJson("INVALID_BODY", "file required", 400);
  }

  let row;
  try {
    row = await vaultStageBlob({
      userId: user.id,
      channelId,
      file: fileEntry,
      requireKind: "image",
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
    return errJson("UPLOAD_FAILED", "Upload failed", 500);
  }

  const mimeOk = /^image\/(png|jpeg|jpg|webp|gif)$/i.test(row.mimeType);
  if (!mimeOk) {
    await prisma.upload.deleteMany({ where: { id: row.id } }).catch(() => undefined);
    await deleteVaultAbsolute(resolveVaultAbs(row.path)).catch(() => undefined);
    return errJson("INVALID_FILE", "Avatar must be PNG, JPG, WebP, or GIF", 400);
  }

  if (!row.uploadedById || row.uploadedById !== user.id) {
    return errJson("FORBIDDEN", "Upload ownership mismatch", 403);
  }

  const nextUrl = `/api/uploads/${row.id}`;
  const prevId = parseAvatarUploadId(m.avatarUrl ?? null);

  await prisma.user.update({
    where: { id: user.id },
    data: { avatarUrl: nextUrl },
  });

  if (prevId && prevId !== row.id) {
    const owned = await prisma.upload.findFirst({
      where: { id: prevId, uploadedById: user.id },
    });
    if (owned && !owned.messageId) {
      await prisma.upload.deleteMany({ where: { id: prevId } });
      await deleteVaultAbsolute(resolveVaultAbs(owned.path)).catch(() => undefined);
    }
  }

  return okJson({
    avatarUrl: nextUrl,
    uploadId: row.id,
    mimeType: row.mimeType,
    size: row.size,
  });
}
