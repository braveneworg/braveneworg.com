/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { SKIP_STANDING } from '@/collections/PromoCodes';
import { auditLimitOf, type CapacityStanding, DEFAULT_FULL_HEADING, DEFAULT_FULL_MESSAGE } from '@/lib/audit-capacity';
import { CACHE_TAGS } from '@/lib/cache-tags';

import { AuditRequestsRepository } from './AuditRequestsRepository';
import { getPayloadClient } from './payload-client';

/** The slots are counted here, once, so the admin screen's own count is skipped. */
const context = { [SKIP_STANDING]: true };

/**
 * One read of the audit capacity: the owner's limit and wording, and a live
 * count of the audit slots held. The global is closed to the public, so the
 * read overrides access (`createGlobalReader` reads as a visitor and cannot).
 * A module-level function, because the cached read below may call nothing
 * else: a `'use cache'` function that captures a function fails the build.
 */
const read = async (): Promise<CapacityStanding> => {
  const payload = await getPayloadClient();
  const [{ limit, heading, message }, held] = await Promise.all([
    payload.findGlobal({ slug: 'audit-capacity', depth: 0, overrideAccess: true, context }),
    AuditRequestsRepository.countSlotsHeld(),
  ]);

  return {
    held,
    limit: auditLimitOf(limit),
    heading: heading || DEFAULT_FULL_HEADING,
    message: message || DEFAULT_FULL_MESSAGE,
  };
};

/**
 * The read every page makes. Cached for hours, not the days the content reads
 * use: Payload runs its change hooks before the database transaction commits
 * (`payload/dist/globals/operations/update.js`), so a request that lands in
 * that gap can cache the old count again after the hook expired it. An hour
 * bounds how long a page can then be wrong, and a wrong page is only a wrong
 * invitation: the form and the pay step ask `standing()`.
 */
const readCached = async (): Promise<CapacityStanding> => {
  'use cache';
  cacheTag(CACHE_TAGS.auditCapacity);
  cacheLife('hours');

  return read();
};

export const AuditCapacityRepository = {
  /** Never cached: a request is stored, or a fee taken, on this answer. */
  standing: read,
  /** For rendering. Expired by the hooks on the global and on audit requests (`src/lib/hooks/revalidate.ts`). */
  cachedStanding: readCached,
};
