"use client";

import { useEffect, useRef } from "react";

export function RemoteAudio({
  streams,
  deafened,
}: {
  streams: Map<string, MediaStream>;
  deafened: boolean;
}) {
  return (
    <div className="pointer-events-none fixed -left-[9999px] top-0 h-px w-px overflow-hidden opacity-0" aria-hidden>
      {[...streams.entries()].map(([userId, stream]) => (
        <AudioEl key={userId} stream={stream} volume={deafened ? 0 : 1} />
      ))}
    </div>
  );
}

function AudioEl({ stream, volume }: { stream: MediaStream; volume: number }) {
  const ref = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    el.volume = volume;
    void el.play().catch(() => undefined);
    return () => {
      el.pause();
      el.srcObject = null;
      el.removeAttribute("src");
    };
  }, [stream, volume]);

  return <audio ref={ref} playsInline autoPlay />;
}
