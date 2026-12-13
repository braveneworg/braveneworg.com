/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import type {
  CollectionSlug,
  DataFromCollectionSlug,
  RequestContext,
  RequiredDataFromCollectionSlug,
  Sort,
  Where,
} from 'payload';

import { getPayloadClient } from './payload-client';

export interface ClosedStoreOptions {
  /** Relationship depth of every read and write; 0 when left out. */
  depth?: number;
  /** Handed to the collection's hooks on every read. */
  context?: RequestContext;
}

export interface ClosedStore<TSlug extends CollectionSlug> {
  create: (data: RequiredDataFromCollectionSlug<TSlug>) => Promise<DataFromCollectionSlug<TSlug>>;
  /** Null, never a throw, when there is no such document. */
  findById: (id: string) => Promise<DataFromCollectionSlug<TSlug> | null>;
  /** The first document the query matches, in the given order. */
  findOne: (where: Where, sort?: Sort) => Promise<DataFromCollectionSlug<TSlug> | null>;
  update: (id: string, data: Partial<RequiredDataFromCollectionSlug<TSlug>>) => Promise<DataFromCollectionSlug<TSlug>>;
  count: (where: Where) => Promise<number>;
}

/**
 * The one way the site reads and writes a collection that is closed to the
 * public: requests, waitlist entries, promo codes, invoices and estimates.
 * The content reader's opposite in two ways. Nothing is cached, because
 * each caller (a pay page, an owner's action, the webhook) must see the
 * latest write. And every call is made past the access rules: no visitor
 * may read these collections, and field access closes a sent document to
 * the admin, so what may change, and when, is for the services to state.
 */
export const closedStore = <TSlug extends CollectionSlug>(
  collection: TSlug,
  { depth = 0, context }: ClosedStoreOptions = {}
): ClosedStore<TSlug> => {
  const reading = context ? { context } : {};

  return {
    create: async (data) => {
      const payload = await getPayloadClient();

      return payload.create({ collection, data, depth, overrideAccess: true });
    },

    findById: async (id) => {
      const payload = await getPayloadClient();

      return payload.findByID({ collection, id, depth, overrideAccess: true, disableErrors: true });
    },

    findOne: async (where, sort) => {
      const payload = await getPayloadClient();
      const { docs } = await payload.find({
        collection,
        where,
        ...(sort ? { sort } : {}),
        limit: 1,
        depth,
        overrideAccess: true,
        ...reading,
      });

      return docs[0] ?? null;
    },

    update: async (id, data) => {
      const payload = await getPayloadClient();

      // Payload types a change as a deep partial of its own, which no generic slug can be shown to satisfy. The
      // interface above holds every caller to its collection's own fields, so the type is dropped for this one call.
      return payload.update({ collection, id, data: data as never, depth, overrideAccess: true });
    },

    count: async (where) => {
      const payload = await getPayloadClient();
      const { totalDocs } = await payload.count({ collection, where, overrideAccess: true });

      return totalDocs;
    },
  };
};
