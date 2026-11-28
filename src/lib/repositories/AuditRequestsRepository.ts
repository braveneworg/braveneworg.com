/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import type { RequiredDataFromCollectionSlug } from 'payload';

import { SLOT_HELD } from '@/lib/audit-capacity';
import type { AuditRequest } from '@/payload-types';

import { getPayloadClient } from './payload-client';

export type NewAuditRequest = RequiredDataFromCollectionSlug<'audit-requests'>;

/** What the Stripe webhook confirmed; see `AuditPaymentService`. */
export interface ConfirmedPayment {
  checkoutSessionId: string;
  paymentIntentId: string;
  customerId: string;
  /** US dollars, as the `services` collection prices things. */
  amount: number;
  /** ISO 8601. */
  paidAt: string;
}

const COLLECTION = 'audit-requests';

/**
 * Never cached: a request is read only by the person it belongs to (through
 * their pay token) or by the webhook, and both must see the latest payment.
 * The collection is closed to the public, so every call overrides access.
 */
export const AuditRequestsRepository = {
  create: async (data: NewAuditRequest): Promise<AuditRequest> => {
    const payload = await getPayloadClient();

    return payload.create({ collection: COLLECTION, data, overrideAccess: true });
  },

  findByPayToken: async (payToken: string): Promise<AuditRequest | null> => {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection: COLLECTION,
      where: { 'payment.payToken': { equals: payToken } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });

    return docs[0] ?? null;
  },

  findById: async (id: string): Promise<AuditRequest | null> => {
    const payload = await getPayloadClient();

    return payload.findByID({ collection: COLLECTION, id, depth: 0, overrideAccess: true, disableErrors: true });
  },

  /** Remembers the open Checkout Session so a second visit to the pay page reuses it. */
  saveCheckoutSession: async (id: string, checkoutSessionId: string): Promise<AuditRequest> => {
    const payload = await getPayloadClient();

    return payload.update({
      collection: COLLECTION,
      id,
      data: { payment: { checkoutSessionId } },
      depth: 0,
      overrideAccess: true,
    });
  },

  /** The one write that turns an Audit Request into a Paid Audit. Only the webhook calls it. */
  recordPayment: async (id: string, payment: ConfirmedPayment): Promise<AuditRequest> => {
    const payload = await getPayloadClient();

    return payload.update({ collection: COLLECTION, id, data: { payment }, depth: 0, overrideAccess: true });
  },

  /** How many requests hold an audit slot right now: Paid Audits the owner has not delivered. */
  countSlotsHeld: async (): Promise<number> => {
    const payload = await getPayloadClient();
    const { totalDocs } = await payload.count({ collection: COLLECTION, where: SLOT_HELD, overrideAccess: true });

    return totalDocs;
  },
};
