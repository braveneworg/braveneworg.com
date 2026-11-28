/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (value: string): Buffer => createHash('sha256').update(value).digest();

/**
 * Compares in constant time. Hashing both sides first gives equal-length
 * buffers, so the comparison leaks neither the secret nor its length. An unset
 * `PREVIEW_SECRET` matches nothing.
 */
export const matchesPreviewSecret = (candidate: string): boolean => {
  const secret = process.env.PREVIEW_SECRET;

  if (!secret) {
    return false;
  }

  return timingSafeEqual(digest(candidate), digest(secret));
};
