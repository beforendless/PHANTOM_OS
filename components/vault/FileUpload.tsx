"use client";

import { useRef } from "react";

import { Button } from "@/components/ui/Button";

export function FileUpload({
  disabled,
  onPick,
  label,
}: {
  disabled?: boolean;
  onPick: (files: File[]) => void;
  label?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="inline-flex">
      <input
        ref={ref}
        hidden
        type="file"
        multiple
        accept=".png,.jpg,.jpeg,.webp,.gif,.txt,.pdf,.zip"
        disabled={disabled}
        onChange={(e) => {
          const xs = [...(e.target.files ?? [])];
          ref.current!.value = "";
          if (!xs.length) return;
          onPick(xs);
        }}
      />
      <Button type="button" variant="ghost" disabled={disabled} onClick={() => ref.current?.click()} className="text-xs uppercase tracking-[0.2em] text-phantom-cyan/90 hover:text-white">
        {label ?? "Attach"}
      </Button>
    </div>
  );
}
