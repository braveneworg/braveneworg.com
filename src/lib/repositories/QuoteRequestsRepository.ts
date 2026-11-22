import 'server-only';

import type { RequiredDataFromCollectionSlug } from 'payload';

import type { QuoteRequest } from '@/payload-types';

import { getPayloadClient } from './payload-client';

export type NewQuoteRequest = RequiredDataFromCollectionSlug<'quote-requests'>;

const COLLECTION = 'quote-requests';

/**
 * Never cached: requests are written by the quote form and read only in the
 * admin. The collection is closed to the public, so the call overrides
 * access.
 */
export const QuoteRequestsRepository = {
  create: async (data: NewQuoteRequest): Promise<QuoteRequest> => {
    const payload = await getPayloadClient();

    return payload.create({ collection: COLLECTION, data, overrideAccess: true });
  },
};
