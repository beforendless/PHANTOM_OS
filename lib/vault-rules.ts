export const IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);

export const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif"]);

export const FILE_MIMES = new Set(["text/plain", "application/pdf", "application/zip"]);

export const FILE_EXT = new Set([".txt", ".pdf", ".zip"]);

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

const BLOCK_EXT = /\.(exe|bat|cmd|com|msc|msi|dll|scr|ps1|vbs|wsf|hta|jsx?|wasm|dmg|apk|ipa)$/i;

const BLOCK_SUBSTRINGS = ["javascript:", "multipart/mixed"];

export type VaultUploadKind = "image" | "file";

export function classifyUpload(kind: VaultUploadKind) {
  return kind === "image"
    ? { max: MAX_IMAGE_BYTES, mimes: IMAGE_MIMES, exts: IMAGE_EXT }
    : { max: MAX_FILE_BYTES, mimes: FILE_MIMES, exts: FILE_EXT };
}

export function sanitizeBaseName(name: string): string {
  const base = name.replace(/\\/g, "/").split("/").pop() ?? "";
  const cleaned = base.replace(/[^\w.\-+()\[\] ]+/g, "_").replace(/\.\.+/g, ".").slice(0, 200);
  return cleaned || "file";
}

export function extensionOf(name: string): string {
  const n = sanitizeBaseName(name);
  const i = n.lastIndexOf(".");
  if (i <= 0) return "";
  return n.slice(i).toLowerCase();
}

export function isBlockedExtension(ext: string): boolean {
  return BLOCK_EXT.test(ext.toLowerCase());
}

export function validateVaultFile(input: {
  originalName: string;
  mimeType: string;
  bytes: Uint8Array | Buffer;
}) {
  const ext = extensionOf(input.originalName);
  if (!ext || isBlockedExtension(ext)) {
    return { ok: false as const, message: "File type blocked" };
  }

  let kind: VaultUploadKind;
  if (IMAGE_EXT.has(ext)) kind = "image";
  else if (FILE_EXT.has(ext)) kind = "file";
  else return { ok: false as const, message: "Unsupported extension" };

  const mime = input.mimeType.toLowerCase().trim();
  if (!mime || BLOCK_SUBSTRINGS.some((s) => mime.includes(s))) {
    return { ok: false as const, message: "Invalid MIME" };
  }

  const cfg = classifyUpload(kind);
  if (!cfg.exts.has(ext)) {
    return { ok: false as const, message: "MIME/extension mismatch" };
  }
  if (!cfg.mimes.has(mime)) {
    const allowOctetTxt = mime === "application/octet-stream" && kind === "file" && ext === ".txt";
    if (!allowOctetTxt) {
      return { ok: false as const, message: "Invalid MIME type" };
    }
  }

  const len = input.bytes.length;
  if (len <= 12) {
    return { ok: false as const, message: "File too small or corrupt" };
  }
  if (len > cfg.max) {
    return { ok: false as const, message: `Max size exceeded (${kind})` };
  }

  const sigOk = magicMatches(kind, ext, input.bytes as Buffer);
  if (!sigOk) {
    return { ok: false as const, message: "File content does not match expected type" };
  }

  return { ok: true as const, kind, max: cfg.max };
}

function magicMatches(kind: VaultUploadKind, ext: string, buf: Buffer): boolean {
  if (kind !== "image") {
    return matchFileFingerprint(ext, buf);
  }

  switch (ext) {
    case ".png":
      return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case ".jpg":
    case ".jpeg":
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case ".gif":
      return buf.subarray(0, 6).equals(Buffer.from("GIF87a")) || buf.subarray(0, 6).equals(Buffer.from("GIF89a"));
    case ".webp": {
      return buf.subarray(0, 4).equals(Buffer.from("RIFF")) && buf.subarray(8, 12).equals(Buffer.from("WEBP"));
    }
    default:
      return false;
  }
}

function matchFileFingerprint(ext: string, buf: Buffer): boolean {
  switch (ext) {
    case ".pdf":
      return buf.subarray(0, 5).toString("ascii") === "%PDF-";
    case ".zip":
      return buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05 || buf[2] === 0x07);
    case ".txt": {
      const sample = buf.subarray(0, Math.min(buf.length, 4096)).toString("utf8");
      return /^[\x09\x0a\x0d\x20-\uD7FF\uE000-\uFFFD]*$/.test(sample);
    }
    default:
      return false;
  }
}
