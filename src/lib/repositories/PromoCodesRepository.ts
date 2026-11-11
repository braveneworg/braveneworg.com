import 'server-only';

import { redemptionsOf, SKIP_STANDING } from '@/collections/PromoCodes';
import type { PromoCode } from '@/payload-types';

import { getPayloadClient } from './payload-client';

const COLLECTION = 'promo-codes';

/** The site's reads skip the standing's count: `countRedemptions` is asked once, on its own. */
const context = { [SKIP_STANDING]: true };

/**
 * Never cached: a code the owner switches off must stop at once, and every
 * read here happens behind a rate limit, on an Apply, a submission or a code
 * request. The collection is closed to the public, so every call overrides
 * access. The redemption count is derived from the audit requests that hold
 * the code, never stored, so deleting an unpaid request frees its slot.
 */
export const PromoCodesRepository = {
  findActiveByCode: async (code: string): Promise<PromoCode | null> => {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection: COLLECTION,
      where: { and: [{ code: { equals: code } }, { active: { equals: true } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      context,
    });

    return docs[0] ?? null;
  },

  countRedemptions: async (code: string): Promise<number> => {
    const payload = await getPayloadClient();
    const { totalDocs } = await payload.count({
      collection: 'audit-requests',
      where: redemptionsOf(code),
      overrideAccess: true,
    });

    return totalDocs;
  },

  /** The one active code the site hands out through the request-a-code form. */
  findOffered: async (): Promise<PromoCode | null> => {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection: COLLECTION,
      where: { and: [{ offered: { equals: true } }, { active: { equals: true } }] },
      sort: '-updatedAt',
      limit: 1,
      depth: 0,
      overrideAccess: true,
      context,
    });

    return docs[0] ?? null;
  },
};
