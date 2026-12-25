/**
 * Lightweight sliding-window rate limiter for serverless routes/actions.
 * Best-effort across warm instances; pair with same-origin checks for abuse resistance.
 */

type Bucket = { times: number[] };

const buckets = new Map<string, Bucket>();

function prune(times: number[], windowMs: number, now: number) {
  return times.filter((t) => now - t < windowMs);
}

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number };

export function rateLimit(
  key: string,
  opts: { limit: number; windowMs: number }
): RateLimitResult {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { times: [] };
  bucket.times = prune(bucket.times, opts.windowMs, now);

  if (bucket.times.length >= opts.limit) {
    const oldest = bucket.times[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((opts.windowMs - (now - oldest)) / 1000));
    buckets.set(key, bucket);
    return { ok: false, retryAfterSec };
  }

  bucket.times.push(now);
  buckets.set(key, bucket);

  // Bound memory on long-lived instances
  if (buckets.size > 5000) {
    const first = buckets.keys().next().value;
    if (first) buckets.delete(first);
  }

  return { ok: true };
}

export function clientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 80);
  }
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 80);
  return "unknown";
}
