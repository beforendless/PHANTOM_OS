/** Best-effort client IP for auditing / throttle keys. */
export function clientIp(req: Request): string | undefined {
  const ff = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (ff) return ff.slice(0, 128);
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 128);
  return undefined;
}
