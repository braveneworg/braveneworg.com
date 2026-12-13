/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { countRedemptions, SKIP_STANDING } from '@/collections/PromoCodes';
import type { PromoCode } from '@/payload-types';

import { closedStore } from './closed-store';
import { getPayloadClient } from './payload-client';

/** The site's reads skip the standing's count: `countRedemptions` is asked once, on its own. */
const store = closedStore('promo-codes', { context: { [SKIP_STANDING]: true } });

/**
 * A closed store: a code the owner switches off must stop at once, and every
 * read here happens behind a rate limit, on an Apply, a submission or a code
 * request. The redemption count is derived from the audit requests and the
 * invoices that hold the code, never stored, so deleting an unpaid request
 * or cancelling an invoice frees its slot.
 */
export const PromoCodesRepository = {
  findActiveByCode: (code: string): Promise<PromoCode | null> =>
    store.findOne({ and: [{ code: { equals: code } }, { active: { equals: true } }] }),

  countRedemptions: async (code: string): Promise<number> => countRedemptions(await getPayloadClient(), code),

  /** The one active code the site hands out through the request-a-code form. */
  findOffered: (): Promise<PromoCode | null> =>
    store.findOne({ and: [{ offered: { equals: true } }, { active: { equals: true } }] }, '-updatedAt'),
};
