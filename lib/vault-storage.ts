import { createWriteStream } from "node:fs";
import { mkdir, unlink } from "node:fs/promises";
import { join, normalize, sep } from "node:path";

import type { VaultUploadKind } from "@/lib/vault-rules";

export function vaultRootAbs() {
  const raw = process.env.PHANTOM_STORAGE_ROOT ?? process.env.UPLOAD_PATH;
  return raw ? normalize(raw) : normalize(join(process.cwd(), "storage"));
}

export function canonicalRelPath(kind: VaultUploadKind, storedName: string) {
  const safe = normalize(storedName).replace(/^(\.\.(?:\/|\\|$))+/, "");
  if (!safe || safe.includes("..") || safe.includes("/") || safe.includes("\\")) {
    throw new Error("Invalid stored filename");
  }
  return kind === "image" ? `uploads/images/${safe}` : `uploads/files/${safe}`;
}

/** Join storage root + relative vault path under storage/uploads/. */
export function resolveVaultAbs(relFromStorageRoot: string) {
  const root = vaultRootAbs();
  const target = normalize(join(root, relFromStorageRoot));
  const uploads = normalize(join(root, "uploads"));
  if (!(target === uploads || target.startsWith(uploads + sep))) {
    throw new Error("Invalid vault path");
  }
  return target;
}

export async function ensureVaultDirs() {
  const root = vaultRootAbs();
  await mkdir(join(root, "uploads", "images"), { recursive: true });
  await mkdir(join(root, "uploads", "files"), { recursive: true });
}

export async function drainWebStreamLimited(stream: ReadableStream<Uint8Array>, maxBytes: number): Promise<Buffer> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > maxBytes) throw new RangeError("TOO_LARGE");
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks.map((u) => Buffer.from(u)));
}

export async function writeVaultFile(kind: VaultUploadKind, storedName: string, data: Buffer) {
  await ensureVaultDirs();
  const rel = canonicalRelPath(kind, storedName);
  const abs = resolveVaultAbs(rel);
  await mkdir(join(abs, ".."), { recursive: true });
  await new Promise<void>((resolve, reject) => {
    const ws = createWriteStream(abs);
    ws.once("finish", () => resolve());
    ws.once("error", reject);
    ws.end(data);
  });
  return { rel, abs };
}

export async function deleteVaultAbsolute(absVerified: string) {
  const uploads = normalize(join(vaultRootAbs(), "uploads"));
  const n = normalize(absVerified);
  if (!(n.startsWith(uploads + sep) || n === uploads)) throw new Error("Invalid path");
  await unlink(n).catch(() => undefined);
}
