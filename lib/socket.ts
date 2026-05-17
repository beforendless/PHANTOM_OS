"use client";

import { io, type Socket } from "socket.io-client";

/** After many consecutive handshake failures (e.g. expired session), stop reconnect spam until next getSocket refresh. */
const MAX_CONSECUTIVE_CONNECT_ERRORS = 16;

let socket: Socket | null = null;
let consecutiveConnectErrors = 0;

export function getSocket(): Socket | null {
  if (typeof window === "undefined") return null;
  const url = process.env.NEXT_PUBLIC_SOCKET_URL;
  if (!url) return null;
  if (!socket) {
    socket = io(url, {
      transports: ["websocket", "polling"],
      autoConnect: true,
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: 50,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10_000,
      timeout: 25_000,
    });
    socket.on("connect", () => {
      consecutiveConnectErrors = 0;
    });
    socket.on("connect_error", () => {
      consecutiveConnectErrors += 1;
      if (consecutiveConnectErrors >= MAX_CONSECUTIVE_CONNECT_ERRORS && socket) {
        const stale = socket;
        socket = null;
        consecutiveConnectErrors = 0;
        stale.disconnect();
      }
    });
  }
  return socket;
}

export function disconnectSocket() {
  consecutiveConnectErrors = 0;
  if (!socket) return;
  const s = socket;
  socket = null;
  s.disconnect();
}
