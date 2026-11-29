/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import type { RequiredDataFromCollectionSlug } from 'payload';

import type { Invoice } from '@/payload-types';

import { getPayloadClient } from './payload-client';

export type NewInvoice = RequiredDataFromCollectionSlug<'invoices'>;

/** What a service may write on a stored invoice: any of its fields, the ones the admin cannot touch included. */
export type InvoiceChange = Partial<NewInvoice>;

const COLLECTION = 'invoices';

/** The estimate an invoice was made from comes with it, for its number. */
const DEPTH = 1;

/**
 * Never cached: an invoice is read by the client it bills (through its
 * token), by the owner's actions and by the webhook, and each must see the
 * latest status. Every call is made past the access rules, which is the only
 * way a sent invoice is written: the collection's field access closes it to
 * the admin and the API, so what may change, and when, is the services' to
 * state (`InvoicingService`, `InvoicePaymentService`).
 */
export const InvoicesRepository = {
  create: async (data: NewInvoice): Promise<Invoice> => {
    const payload = await getPayloadClient();

    return payload.create({ collection: COLLECTION, data, depth: DEPTH, overrideAccess: true });
  },

  findByToken: async (token: string): Promise<Invoice | null> => {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection: COLLECTION,
      where: { token: { equals: token } },
      limit: 1,
      depth: DEPTH,
      overrideAccess: true,
    });

    return docs[0] ?? null;
  },

  findById: async (id: string): Promise<Invoice | null> => {
    const payload = await getPayloadClient();

    return payload.findByID({ collection: COLLECTION, id, depth: DEPTH, overrideAccess: true, disableErrors: true });
  },

  update: async (id: string, data: InvoiceChange): Promise<Invoice> => {
    const payload = await getPayloadClient();

    return payload.update({ collection: COLLECTION, id, data, depth: DEPTH, overrideAccess: true });
  },
};
