import 'server-only';

interface RateLimiterOptions {
  /** Requests allowed per key inside one window. */
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
}

/**
 * An in-memory sliding window per key (the visitor's IP). Refused requests are
 * not recorded, so retrying while blocked does not extend the block.
 *
 * Memory is per server instance: on Vercel each instance counts on its own, so
 * this slows a single sender down rather than enforcing a global cap.
 * Turnstile is the primary guard; see the README decisions log.
 */
export const createRateLimiter = ({ limit, windowMs }: RateLimiterOptions) => {
  const hits = new Map<string, number[]>();

  return {
    check: (key: string, now: number = Date.now()): RateLimitResult => {
      const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);

      if (recent.length >= limit) {
        hits.set(key, recent);
        return { allowed: false };
      }

      hits.set(key, [...recent, now]);
      return { allowed: true };
    },
  };
};

const TEN_MINUTES = 10 * 60 * 1000;

/** The audit form's limiter: 5 requests per IP per 10 minutes. */
export const RateLimiter = createRateLimiter({ limit: 5, windowMs: TEN_MINUTES });
