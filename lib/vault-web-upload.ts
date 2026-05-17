import { randomUUID } from "node:crypto";

import type { Upload } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { classifyUpload, sanitizeBaseName, validateVaultFile } from "@/lib/vault-rules";
import { drainWebStreamLimited, writeVaultFile } from "@/lib/vault-storage";

export type VaultUploadedRow = Upload;

/** Persists staged upload (not attached to a message). Caller must authorize channel membership. */
export async function vaultStageBlob(params: {
  userId: string;
  channelId: string;
  file: File;
  /** When set, restricts allowed vault classification result */
  requireKind?: "image";
}): Promise<VaultUploadedRow> {
  const fileEntry = params.file;
  const originalName = sanitizeBaseName(fileEntry.name);
  const extFromName =
    originalName.includes(".") && originalName.lastIndexOf(".") > -1
      ? originalName.slice(originalName.lastIndexOf(".")).toLowerCase()
      : "";

  let maxDrain = Math.max(classifyUpload("image").max, classifyUpload("file").max);
  if ([".png", ".jpg", ".jpeg", ".webp", ".gif"].includes(extFromName)) {
    maxDrain = classifyUpload("image").max;
  }
  if ([".txt", ".pdf", ".zip"].includes(extFromName)) {
    maxDrain = classifyUpload("file").max;
  }

  const buf = await drainWebStreamLimited(fileEntry.stream(), maxDrain);
  const mimeTypeRaw =
    typeof fileEntry.type === "string" && fileEntry.type.trim() ? fileEntry.type : "application/octet-stream";
  const mimeType = mimeTypeRaw.toLowerCase();

  const checked = validateVaultFile({ originalName, mimeType, bytes: buf });
  if (!checked.ok) {
    throw Object.assign(new Error(checked.message), { code: "INVALID_FILE", status: 400 });
  }

  if (params.requireKind && checked.kind !== params.requireKind) {
    throw Object.assign(new Error("Image required"), { code: "INVALID_FILE", status: 400 });
  }

  const suffix = originalName.includes(".") ? extFromName : "";
  const storedName = `${randomUUID()}${suffix}`;
  await writeVaultFile(checked.kind, storedName, buf);

  const relPath = checked.kind === "image" ? `uploads/images/${storedName}` : `uploads/files/${storedName}`;

  return prisma.upload.create({
    data: {
      originalName,
      storedName,
      mimeType,
      size: buf.length,
      path: relPath,
      uploadedById: params.userId,
      channelId: params.channelId,
      messageId: null,
    },
  });
}
