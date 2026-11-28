/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
 *
 * Keys whose window has passed are swept out at most once per window, so
 * memory holds only visitors seen in the last two windows.
 */
export const createRateLimiter = ({ limit, windowMs }: RateLimiterOptions) => {
  const hits = new Map<string, number[]>();
  let lastSweep = 0;

  const sweep = (now: number): void => {
    if (now - lastSweep < windowMs) {
      return;
    }

    lastSweep = now;
    hits.forEach((times, key) => {
      if (times.every((time) => now - time >= windowMs)) {
        hits.delete(key);
      }
    });
  };

  return {
    /** How many visitors are being tracked. */
    size: (): number => hits.size,
    check: (key: string, now: number = Date.now()): RateLimitResult => {
      sweep(now);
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

/** The lead gate's limiter, shared by every form: 5 submissions per IP per 10 minutes, across all of them. */
export const RateLimiter = createRateLimiter({ limit: 5, windowMs: TEN_MINUTES });

/**
 * The promo code Apply button's own limiter: 10 tries per IP per 10 minutes.
 * Guessing is the one attack on a promo code, and ten tries are nothing
 * against a shape with letters enough: how many strings a shape allows is
 * the owner's choice (`PROMO_CODE_SHAPES`), and the limiter is no stand-in
 * for it. A limiter of its own keeps a typo from spending the lead gate's
 * budget for the submission and the payment that follow.
 */
export const PromoRateLimiter = createRateLimiter({ limit: 10, windowMs: TEN_MINUTES });
