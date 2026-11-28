/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * The visitor's IP as the hosting proxy reports it: the first entry of
 * `x-forwarded-for`, else `x-real-ip`. Used only to key the rate limiter and
 * to pass to Turnstile; never stored.
 */
export const clientIp = (requestHeaders: Headers): string =>
  requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() || requestHeaders.get('x-real-ip') || 'unknown';
