"use client";

import clsx from "clsx";
import React from "react";

export function DropZone({
  disabled,
  onFiles,
  children,
  className,
}: {
  disabled?: boolean;
  onFiles: (files: File[]) => void;
  children: React.ReactNode;
  className?: string;
}) {
  const [drag, setDrag] = React.useState(false);

  return (
    <div
      className={clsx(
        "relative rounded-3xl outline-none transition",
        drag && !disabled ? "shadow-glow-cyan ring-1 ring-phantom-cyan/50" : "ring-1 ring-transparent",
        className,
      )}
      onDragEnter={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setDrag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        if (disabled) return;
        const dt = e.dataTransfer;
        const list = [...(dt.files ? Array.from(dt.files) : [])];
        const ok = list.filter((f) => f && f.name);
        if (ok.length) onFiles(ok);
      }}
    >
      {children}
    </div>
  );
}
