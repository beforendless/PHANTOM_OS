type BroadcastBody = { room: string; event: string; payload: unknown };

export async function socketBroadcast(body: BroadcastBody): Promise<void> {
  const base = process.env.SOCKET_INTERNAL_URL ?? "http://127.0.0.1:3002";
  const secret = process.env.INTERNAL_SOCKET_SECRET;
  if (!secret) {
    return;
  }
  await fetch(`${base}/internal/broadcast`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-internal-secret": secret,
    },
    body: JSON.stringify(body),
  }).catch(() => undefined);
}
