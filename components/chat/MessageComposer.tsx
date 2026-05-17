"use client";

import clsx from "clsx";
import { useMemo, useState } from "react";

import type { ChatAttachment, ChatMessage } from "@/lib/chat-types";

import { replyAuthorLabel } from "@/lib/chat-names";

import { Button } from "@/components/ui/Button";
import { DropZone } from "@/components/vault/DropZone";
import { FileUpload } from "@/components/vault/FileUpload";
import { UploadProgress } from "@/components/vault/UploadProgress";
import { VaultGallery } from "@/components/vault/VaultGallery";
import { xhrUploadMultipart } from "@/lib/upload-xhr";

type Staged = {
  key: string;
  name: string;
  mimeType?: string;
  size?: number;
  progress: number;
  error?: string;
  uploadId?: string;
};

export function MessageComposer({
  channelId,
  replyTo,
  onClearReply,
  onSend,
  onTyping,
}: {
  channelId: string | null;
  replyTo: ChatMessage | null;
  onClearReply: () => void;
  onSend: (text: string, uploadIds?: string[]) => void | Promise<void>;
  onTyping: () => void;
}) {
  const [text, setText] = useState("");
  const [staging, setStaging] = useState<Staged[]>([]);

  const readyGallery = useMemo(
    (): ChatAttachment[] =>
      staging
        .filter((s) => s.uploadId && s.mimeType)
        .map((s) => ({
          id: s.uploadId!,
          originalName: s.name,
          mimeType: s.mimeType!,
          size: s.size ?? 0,
        })),
    [staging],
  );

  async function ingestFiles(filesIn: File[]) {
    const files = [...filesIn].slice(0, 8).filter(Boolean);
    if (!channelId) return;

    await Promise.all(
      files.map(async (file) => {
        const key = `${crypto.randomUUID()}_${file.name}`;
        setStaging((prev) => [
          ...prev,
          {
            key,
            name: file.name,
            progress: 0,
          },
        ]);

        try {
          const fd = new FormData();
          fd.append("channelId", channelId);
          fd.append("file", file);
          const res = await xhrUploadMultipart({
            url: "/api/uploads",
            formData: fd,
            onProgress: (f) =>
              setStaging((prev) => prev.map((s) => (s.key === key ? { ...s, progress: f } : s))),
          });

          const json = (await res.json()) as {
            ok?: boolean;
            error?: { code?: string; message?: string };
            data?: { id?: string; originalName?: string; mimeType?: string; size?: number };
          };

          if (!res.ok || !json.ok || !json.data?.id) {
            const msg =
              json.error?.message ??
              (!(res.ok) ? await res.clone().text().catch(() => "Upload rejected") : "Upload rejected");
            setStaging((prev) =>
              prev.map((s) => (s.key === key ? { ...s, error: msg, progress: s.progress || 1 } : s)),
            );
            return;
          }

          setStaging((prev) =>
            prev.map((s) =>
              s.key === key
                ? {
                    ...s,
                    uploadId: json.data!.id,
                    mimeType: json.data!.mimeType,
                    size: json.data!.size,
                    progress: 1,
                    error: undefined,
                  }
                : s,
            ),
          );
        } catch {
          setStaging((prev) =>
            prev.map((s) => (s.key === key ? { ...s, error: "Upload failed", progress: s.progress || 1 } : s)),
          );
        }
      }),
    );
  }

  async function submit() {
    const t = text.trim();
    const ids = staging.map((s) => s.uploadId).filter(Boolean) as string[];
    if (!t && ids.length === 0) return;
    await Promise.resolve(onSend(t, ids));
    setText("");
    setStaging([]);
  }

  const uploading = staging.some((s) => s.progress < 1 && !s.error);
  const hasErr = staging.some((s) => s.error);

  return (
    <DropZone
      disabled={!channelId}
      onFiles={(files) => void ingestFiles(files)}
      className={clsx(channelId ? "bg-phantom-graphite/30" : "opacity-50")}
    >
      <div className="border-t border-white/5 bg-phantom-obsidian/90 px-4 py-3 backdrop-blur-xl">
        {replyTo ? (
          <div className="mb-2 flex items-center justify-between rounded-xl border border-phantom-cyan/30 bg-phantom-graphite/80 px-3 py-2 text-xs text-zinc-300">
            <span>
              Replying to <strong className="text-white">{replyAuthorLabel(replyTo.author)}</strong>
            </span>
            <button type="button" className="text-zinc-500 hover:text-white" onClick={onClearReply}>
              ✕
            </button>
          </div>
        ) : null}
        {readyGallery.length ? <VaultGallery className="mb-3 rounded-3xl bg-white/5" uploads={readyGallery} /> : null}
        {staging.some((s) => !s.uploadId) && (
          <div className="mb-3 space-y-2">
            {staging
              .filter((s) => s.uploadId === undefined)
              .map((s) => (
                <div key={s.key} className="rounded-xl border border-white/10 bg-phantom-steel/50 px-3 py-2 text-xs">
                  <div className="flex items-center justify-between gap-3 text-[11px] text-zinc-400">
                    <span className="truncate text-white/90">{s.name}</span>
                    {s.error ? <span className="text-phantom-danger">Fail</span> : <span>Vault ingress</span>}
                  </div>
                  <div className="mt-2">
                    <UploadProgress value={s.error ? 1 : s.progress} />
                  </div>
                  {s.error ? <p className="mt-2 text-[10px] text-phantom-danger">{s.error}</p> : null}
                </div>
              ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 border-b border-white/5 pb-2">
          <FileUpload disabled={!channelId || uploading} onPick={(xs) => void ingestFiles(xs)} />
          {hasErr ? (
            <button
              type="button"
              className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 hover:text-phantom-danger"
              onClick={() => setStaging((prev) => prev.filter((s) => !(s.uploadId === undefined && s.error)))}
            >
              Clear failed
            </button>
          ) : null}
        </div>
        <div className="flex gap-3 pt-3">
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              onTyping();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void submit();
              }
            }}
            rows={2}
            placeholder={channelId ? "Signal…" : "Pick a channel"}
            disabled={!channelId}
            className="min-h-[52px] flex-1 resize-none rounded-2xl border border-white/10 bg-phantom-graphite/90 px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-phantom-violet/40 disabled:opacity-45"
          />
          <Button
            type="button"
            className="self-end"
            disabled={
              !channelId ||
              staging.some((s) => !s.uploadId && !s.error && s.progress < 1) ||
              (!text.trim() && !staging.some((s) => s.uploadId))
            }
            onClick={() => void submit()}
          >
            Send
          </Button>
        </div>
        <p className="mt-2 text-[10px] text-zinc-600">
          Enter · Shift+Enter newline · images ≤10MB · files ≤50MB · drag-drop supported
        </p>
      </div>
    </DropZone>
  );
}
