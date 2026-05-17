import { socketBroadcast } from "@/lib/socket-internal";

export function emitAdminRealtime(event: string, payload: unknown) {
  void socketBroadcast({ room: "admin:panel", event, payload });
}

export function emitUserRealtime(userId: string, event: string, payload: unknown) {
  void socketBroadcast({ room: `user:${userId}`, event, payload });
}
