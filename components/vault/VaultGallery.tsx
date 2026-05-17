"use client";

import clsx from "clsx";

import type { ChatAttachment } from "@/lib/chat-types";

import { FileCard } from "@/components/vault/FileCard";
import { ImagePreview } from "@/components/vault/ImagePreview";

export function VaultGallery({
  uploads,
  className,
}: {
  uploads: ChatAttachment[];
  className?: string;
}) {
  if (!uploads?.length) return null;
  return (
    <div className={clsx("flex flex-wrap gap-3 rounded-3xl bg-black/20 p-2", className)}>
      {uploads.map((u) =>
        /^image\//i.test(u.mimeType) ? (
          <ImagePreview key={u.id} uploadId={u.id} />
        ) : (
          <FileCard key={u.id} attachment={u} />
        ),
      )}
    </div>
  );
}
