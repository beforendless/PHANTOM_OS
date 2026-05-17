import { createReadStream, existsSync } from "node:fs";
import { Readable } from "node:stream";

import { getCurrentUser } from "@/lib/auth";
import { errJson } from "@/lib/api-result";
import { ChatAccessError } from "@/lib/chat-access";
import { prisma } from "@/lib/prisma";
import {
  authorizeUploadDelete,
  authorizeUploadDownload,
} from "@/lib/upload-access";
import { deleteVaultAbsolute, resolveVaultAbs } from "@/lib/vault-storage";

export const runtime = "nodejs";

function asciiFilename(name: string) {
  return name.replace(/[^\x20-\x7e]+/g, "_").slice(0, 180);
}

export async function GET(_req: Request, ctx: { params: Promise<{ uploadId: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return errJson("UNAUTHORIZED", "Authentication required", 401);
  }

  const { uploadId } = await ctx.params;
  let uploadRow;
  try {
    uploadRow = await authorizeUploadDownload(user.id, uploadId);
  } catch (e) {
    if (e instanceof ChatAccessError) return errJson(e.code, e.message, e.status);
    return errJson("ERROR", "Access denied", 403);
  }

  const abs = resolveVaultAbs(uploadRow.path);

  if (!existsSync(abs)) {
    return errJson("MISSING_FILE", "File missing", 404);
  }

  try {
    const stream = createReadStream(abs);
    const webBody = Readable.toWeb(stream);

    const isInlineImg = /^image\/(png|gif|webp|jpeg|jpg)$/i.test(uploadRow.mimeType);
    const name = asciiFilename(uploadRow.originalName || "download");

    return new Response(webBody as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": uploadRow.mimeType,
        ...(isInlineImg
          ? { "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(name)}` }
          : { "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}` }),
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    return errJson("MISSING_FILE", "File missing", 404);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ uploadId: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return errJson("UNAUTHORIZED", "Authentication required", 401);
  }

  try {
    const { uploadId } = await ctx.params;
    const row = await authorizeUploadDelete(user.id, uploadId);
    const abs = resolveVaultAbs(row.path);
    await prisma.upload.delete({ where: { id: row.id } });
    await deleteVaultAbsolute(abs);
    return new Response(null, { status: 204 });
  } catch (e) {
    if (e instanceof ChatAccessError) return errJson(e.code, e.message, e.status);
    return errJson("FORBIDDEN", "Forbidden", 403);
  }
}
