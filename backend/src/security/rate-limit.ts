/**
 * Sliding-window rate limiter.
 * Note: Uses in-memory storage suitable for single-instance/dev deployments.
 * For multi-region/serverless production at scale, swap store with Upstash Redis.
 */

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetMs: number;
}

export function checkRateLimit(
  key: string,
  limit = 30,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;
  const bucket = buckets.get(key) || { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > windowStart);

  if (bucket.timestamps.length >= limit) {
    const resetMs = Math.max(0, bucket.timestamps[0] + windowMs - now);
    buckets.set(key, bucket);
    return { allowed: false, remaining: 0, resetMs };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);

  // Light opportunistic cleanup
  if (buckets.size > 5000) {
    buckets.forEach((b, k) => {
      if (b.timestamps.every((t) => t <= windowStart)) buckets.delete(k);
    });
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - bucket.timestamps.length),
    resetMs: windowMs,
  };
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'unknown';
}
