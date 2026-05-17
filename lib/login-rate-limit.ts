/** Simple sliding-window throttle (production: replace with Redis / edge KV). */

const WINDOWS_MS = 15 * 60 * 1000;
const MAX_PER_WINDOW = 20;
const buckets = new Map<string, number[]>();

function prune(ts: number, arr: number[]) {
  const cutoff = ts - WINDOWS_MS;
  while (arr.length && arr[0]! < cutoff) arr.shift();
  return arr;
}

export function shouldThrottleLogin(bucketKey: string): boolean {
  const now = Date.now();
  let arr = buckets.get(bucketKey) ?? [];
  arr = prune(now, arr);
  if (arr.length >= MAX_PER_WINDOW) {
    buckets.set(bucketKey, arr);
    return true;
  }
  arr.push(now);
  buckets.set(bucketKey, arr);
  return false;
}
