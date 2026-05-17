"use client";

import { useEffect } from "react";

/** Production-safe segment error fallback (App Router). */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      // eslint-disable-next-line no-console
      console.error("[phantom-app] route error boundary", error);
    }
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm uppercase tracking-[0.2em] text-zinc-500">Phantom</p>
      <h2 className="text-xl font-medium text-zinc-100">Something disconnected</h2>
      <p className="max-w-md text-sm text-zinc-400">
        A page error occurred. You can retry or return to the shell.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-white"
      >
        Try again
      </button>
    </div>
  );
}
