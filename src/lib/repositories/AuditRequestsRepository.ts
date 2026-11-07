import 'server-only';

import type { RequiredDataFromCollectionSlug } from 'payload';

import type { AuditRequest } from '@/payload-types';

import { getPayloadClient } from './payload-client';

export type NewAuditRequest = RequiredDataFromCollectionSlug<'audit-requests'>;

/**
 * Writes only, never cached. The collection is closed to the public, and the
 * audit server action is the one caller, so access is overridden here.
 */
export const AuditRequestsRepository = {
  create: async (data: NewAuditRequest): Promise<AuditRequest> => {
    const payload = await getPayloadClient();

    return payload.create({ collection: 'audit-requests', data, overrideAccess: true });
  },
};
