/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Where } from 'payload';

import type { FullNotice } from '@/lib/audit-capacity';
import { discountedAmount, type StoredPromo } from '@/lib/promo-code';
import type { AuditRequest } from '@/payload-types';

/**
 * What it means for an audit request's fee to be paid, and what a requester
 * owes until it is: the one statement of each, as the browser, the server
 * and the collection read them. Types and pure functions only, since the
 * collection config and client components both import it. The words are the
 * glossary's (`GLOSSARY.md`, "Payment state", "Amount owed", "Paid Audit").
 */

/** As much of an audit request as "paid" reads. */
type PaymentCandidate = Partial<Pick<AuditRequest, 'payment'>>;

/**
 * Whether a request is a Paid Audit. Only the Stripe webhook writes the
 * payment date, so the date is the payment. The same rule as `PAID`, for a
 * document.
 */
export const isPaid = (request: PaymentCandidate | null | undefined): boolean => Boolean(request?.payment?.paidAt);

/** Any real date is later: a comparison is how a query says "paid" without matching a stored null. */
const EPOCH = '1970-01-01T00:00:00.000Z';

/** The same rule as `isPaid`, for the database. */
export const PAID: Where = { 'payment.paidAt': { greater_than: EPOCH } };

/**
 * The amount owed for an unpaid request, in US dollars: the audit price as
 * it is now, less the percent the request's promo code fixed at submission
 * (ADR 0002). Checkout charges the same price through the coupon for the
 * same percent, so this number and the receipt agree.
 */
export const amountOwed = (price: number, promo?: Pick<StoredPromo, 'percent'>): number =>
  discountedAmount(price, promo?.percent ?? 0);

/**
 * Where a request's fee stands, as the server answers it and the pay page
 * and the modal show it.
 *
 * - `paid`: the webhook recorded the payment, or Stripe has it ahead of the
 *   webhook.
 * - `processing`: Checkout finished but the money has not settled (a bank
 *   debit).
 * - `unpaid`: nothing has been paid.
 * - `checkout`: unpaid, with the Checkout Session to pay through.
 * - `full`: unpaid, and audits are full, so no fee is taken.
 * - `unknown`: no request carries the token.
 */
export type PaymentState =
  | { kind: 'paid' }
  | { kind: 'processing' }
  | { kind: 'unpaid' }
  | { kind: 'checkout'; clientSecret: string }
  | { kind: 'full'; notice: FullNotice }
  | { kind: 'unknown' };

/**
 * What a checkout action answers: the payment state, or a refusal that says
 * nothing about it (too many attempts, or Stripe or the database is down)
 * with the words to show.
 */
export type PaymentAnswer = PaymentState | { kind: 'refused'; message: string };

/** What the pay page shows of one audit request. */
export interface AuditBill {
  businessName: string;
  websiteUrl: string;
  /** Who is paying: the start of a waitlist entry, should audits be full. */
  requester: { email: string; phone?: string };
  /** The promo code the request was stored with. */
  promo?: StoredPromo;
  /** The amount owed in US dollars; absent when the audit price cannot be charged. */
  amount?: number;
}

/** What the browser needs to open Checkout; absent when Stripe or the audit's price is not configured. */
export interface AuditCheckoutSettings {
  publishableKey: string;
  /** The audit's price in US dollars. */
  amount: number;
}
