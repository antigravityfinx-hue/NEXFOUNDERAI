/**
 * In-memory sliding-window rate limiter per IP.
 * Suitable for single-instance deployments; for multi-instance (Vercel edge with many
 * functions), replace the store with an external KV such as Upstash Redis.
 */

type WindowEntry = {
  timestamps: number[];
};

const store = new Map<string, WindowEntry>();

/** Remove entries older than the window to prevent unbounded memory growth. */
function purgeOldEntries(now: number, windowMs: number): void {
  for (const [key, entry] of store) {
    entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);
    if (entry.timestamps.length === 0) {
      store.delete(key);
    }
  }
}

let lastPurge = Date.now();
const PURGE_INTERVAL_MS = 60_000;

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterMs: number };

/**
 * Check whether the given key (typically an IP address) is within the rate limit.
 * @param key      Identifier — usually the client IP.
 * @param limit    Maximum number of requests allowed in the window.
 * @param windowMs Rolling window duration in milliseconds.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();

  if (now - lastPurge > PURGE_INTERVAL_MS) {
    purgeOldEntries(now, windowMs);
    lastPurge = now;
  }

  const entry = store.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);

  if (entry.timestamps.length >= limit) {
    const oldest = entry.timestamps[0]!;
    const retryAfterMs = windowMs - (now - oldest);
    store.set(key, entry);
    return { allowed: false, retryAfterMs };
  }

  entry.timestamps.push(now);
  store.set(key, entry);
  return { allowed: true };
}
