/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import type { RequiredDataFromCollectionSlug } from 'payload';

import { SLOT_HELD } from '@/lib/audit-capacity';
import type { ConfirmedPayment } from '@/lib/checkout-session';
import type { AuditRequest } from '@/payload-types';

import { closedStore } from './closed-store';

export type NewAuditRequest = RequiredDataFromCollectionSlug<'audit-requests'>;

const store = closedStore('audit-requests');

/**
 * A closed store: a request is read only by the person it belongs to
 * (through their pay token) or by the webhook, and both must see the latest
 * payment.
 */
export const AuditRequestsRepository = {
  create: (data: NewAuditRequest): Promise<AuditRequest> => store.create(data),

  findByPayToken: (payToken: string): Promise<AuditRequest | null> =>
    store.findOne({ 'payment.payToken': { equals: payToken } }),

  findById: (id: string): Promise<AuditRequest | null> => store.findById(id),

  /** Remembers the open Checkout Session so a second visit to the pay page reuses it. */
  saveCheckoutSession: (id: string, checkoutSessionId: string): Promise<AuditRequest> =>
    store.update(id, { payment: { checkoutSessionId } }),

  /** The one write that turns an Audit Request into a Paid Audit. Only the webhook calls it. */
  recordPayment: (id: string, payment: ConfirmedPayment): Promise<AuditRequest> => store.update(id, { payment }),

  /** How many requests hold an audit slot right now: Paid Audits the owner has not delivered. */
  countSlotsHeld: (): Promise<number> => store.count(SLOT_HELD),
};
