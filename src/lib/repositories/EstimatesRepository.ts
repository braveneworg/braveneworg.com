/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import type { RequiredDataFromCollectionSlug } from 'payload';

import type { Estimate } from '@/payload-types';

import { getPayloadClient } from './payload-client';

export type NewEstimate = RequiredDataFromCollectionSlug<'estimates'>;

/** What a service may write on a stored estimate: any of its fields, the ones the admin cannot touch included. */
export type EstimateChange = Partial<NewEstimate>;

const COLLECTION = 'estimates';

/**
 * Never cached, and every call made past the access rules, for the reasons
 * `InvoicesRepository` gives: an estimate is closed to the public and fixed
 * once sent, so `InvoicingService` is the one writer of a sent one.
 */
export const EstimatesRepository = {
  create: async (data: NewEstimate): Promise<Estimate> => {
    const payload = await getPayloadClient();

    return payload.create({ collection: COLLECTION, data, depth: 0, overrideAccess: true });
  },

  findByToken: async (token: string): Promise<Estimate | null> => {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection: COLLECTION,
      where: { token: { equals: token } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });

    return docs[0] ?? null;
  },

  findById: async (id: string): Promise<Estimate | null> => {
    const payload = await getPayloadClient();

    return payload.findByID({ collection: COLLECTION, id, depth: 0, overrideAccess: true, disableErrors: true });
  },

  update: async (id: string, data: EstimateChange): Promise<Estimate> => {
    const payload = await getPayloadClient();

    return payload.update({ collection: COLLECTION, id, data, depth: 0, overrideAccess: true });
  },
};
