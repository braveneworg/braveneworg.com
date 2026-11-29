/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { createRateLimiter, PromoRateLimiter, RateLimiter } from './RateLimiter';

const MINUTE = 60_000;

describe('createRateLimiter', () => {
  it('allows requests up to the limit inside the window', () => {
    const limiter = createRateLimiter({ limit: 3, windowMs: 10 * MINUTE });

    expect([0, 1, 2].map((minute) => limiter.check('203.0.113.7', minute * MINUTE).allowed)).toEqual([
      true,
      true,
      true,
    ]);
  });

  it('refuses the request over the limit', () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 10 * MINUTE });
    limiter.check('203.0.113.7', 0);
    limiter.check('203.0.113.7', MINUTE);

    expect(limiter.check('203.0.113.7', 2 * MINUTE).allowed).toBe(false);
  });

  it('slides: requests older than the window stop counting', () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 10 * MINUTE });
    limiter.check('203.0.113.7', 0);
    limiter.check('203.0.113.7', MINUTE);

    expect(limiter.check('203.0.113.7', 10 * MINUTE + 1).allowed).toBe(true);
  });

  it('does not count refused requests against the visitor', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 10 * MINUTE });
    limiter.check('203.0.113.7', 0);
    limiter.check('203.0.113.7', MINUTE);
    limiter.check('203.0.113.7', 2 * MINUTE);

    expect(limiter.check('203.0.113.7', 10 * MINUTE + 1).allowed).toBe(true);
  });

  it('counts each IP separately', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 10 * MINUTE });
    limiter.check('203.0.113.7', 0);

    expect(limiter.check('198.51.100.4', 0).allowed).toBe(true);
  });
});

describe('memory', () => {
  // Without a sweep, every IP ever seen stays in memory for the life of the
  // process, and rotating IPs would grow it without bound.
  it('forgets a visitor once their window has passed', () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 10 * MINUTE });
    limiter.check('203.0.113.7', 0);
    limiter.check('198.51.100.4', 0);

    limiter.check('192.0.2.1', 10 * MINUTE + 1);

    expect(limiter.size()).toBe(1);
  });

  it('keeps visitors still inside their window', () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 10 * MINUTE });
    limiter.check('203.0.113.7', 0);

    limiter.check('192.0.2.1', 5 * MINUTE);

    expect(limiter.size()).toBe(2);
  });
});

describe('RateLimiter', () => {
  it('is the app-wide limiter: 5 requests per IP per 10 minutes', () => {
    const results = [0, 1, 2, 3, 4, 5].map(() => RateLimiter.check('192.0.2.55').allowed);

    expect(results).toEqual([true, true, true, true, true, false]);
  });
});

describe('PromoRateLimiter', () => {
  // Guessing is the one attack on a promo code; ten tries per ten minutes
  // is nothing against a shape with letters enough, and it keeps a typo from
  // spending the lead gate's budget for the submission and the payment.
  it('allows 10 tries per IP per 10 minutes, apart from the app-wide limiter', () => {
    const results = Array.from({ length: 11 }, () => PromoRateLimiter.check('192.0.2.56').allowed);

    expect({ results, appWide: RateLimiter.check('192.0.2.56').allowed }).toEqual({
      results: [...Array.from({ length: 10 }, () => true), false],
      appWide: true,
    });
  });
});
