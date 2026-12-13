/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { amountOwed } from '@/lib/audit-payment';
import { businessDay, dayAfter, isoOfDay } from '@/lib/business-day';
import { storedPromo } from '@/lib/promo-code';

/**
 * What an invoice and an estimate are, as the admin, the server and the
 * pages a client reads all state it: the states a document goes through,
 * its number, its total, when it is due and when it is overdue. Types and
 * pure functions only, since the collection configs and client components
 * both import it. The words are the glossary's (`GLOSSARY.md`, "Invoicing").
 */

/** An invoice is a draft until it is sent, then sent until it is paid or cancelled. */
export const INVOICE_STATUSES = ['draft', 'sent', 'paid', 'cancelled'] as const;

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

/** An estimate is never payable, so it has no paid state. */
export const ESTIMATE_STATUSES = ['draft', 'sent', 'cancelled'] as const;

export type EstimateStatus = (typeof ESTIMATE_STATUSES)[number];

/** How an invoice's money arrived: through Stripe, or one of the ways the owner records by hand. */
export const RECORDED_METHODS = ['check', 'bank-transfer', 'cash'] as const;

export type RecordedMethod = (typeof RECORDED_METHODS)[number];

export type PaymentMethod = RecordedMethod | 'stripe';

/** How a receipt says an invoice was paid: "paid by check". Stripe takes more than cards, so it is "online". */
export const paidHow = (method: PaymentMethod): string => {
  switch (method) {
    case 'stripe':
      return 'online';
    case 'check':
      return 'by check';
    case 'bank-transfer':
      return 'by bank transfer';
    case 'cash':
      return 'in cash';
  }
};

/** The first invoice is INV-1001 and the first estimate EST-1001: the owner had sent none before. */
export const FIRST_NUMBER = 1001;

export const invoiceNumber = (count: number): string => `INV-${count}`;

export const estimateNumber = (count: number): string => `EST-${count}`;

const CENTS = 100;

/** Floating point's own error on an amount with two decimals, and far less than the cent it must not hide. */
const ROUNDING_SLACK = 1e-6;

/** Whether an amount is dollars and whole cents, and not less than nothing: what a line item may cost. */
export const isWholeCents = (amount: number): boolean => {
  const cents = amount * CENTS;

  return Number.isFinite(amount) && amount >= 0 && Math.abs(cents - Math.round(cents)) < ROUNDING_SLACK;
};

/** As much of a line item as the total reads. */
interface Cost {
  amount?: number | null;
}

/**
 * The total: the sum of the costs of the line items, in US dollars, before
 * any promo code. Added in cents, so it is never a fraction of one.
 */
export const totalOf = (lineItems: readonly Cost[] | null | undefined): number =>
  (lineItems ?? []).reduce((cents, { amount }) => cents + Math.round((amount ?? 0) * CENTS), 0) / CENTS;

/** Net 7 (business plan): an invoice is due seven days after it is sent, unless the owner set another day. */
export const NET_DAYS = 7;

/** The date due of an invoice sent at `dateSent` with no day of its own. */
export const dateDueAfter = (dateSent: string): string => isoOfDay(dayAfter(businessDay(dateSent), NET_DAYS));

/** As much of an invoice as its standing reads. An estimate has no date due and is never overdue. */
interface Standing {
  status?: InvoiceStatus | null;
  dateDue?: string | null;
}

/** Whether a sent invoice's date due has passed unpaid. Worked out, never stored. */
export const isOverdue = ({ status, dateDue }: Standing, now: Date | string): boolean =>
  status === 'sent' && typeof dateDue === 'string' && dateDue !== '' && businessDay(now) > businessDay(dateDue);

const STATUS_NAMES: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  cancelled: 'Cancelled',
};

/** A status as the admin names it. A document that is not stored yet is a draft. */
export const statusName = (status: InvoiceStatus | null | undefined): string => STATUS_NAMES[status ?? 'draft'];

/** Where a document stands, as the admin's list says it: its status, or Overdue. */
export const standingOf = (document: Standing, now: Date | string): string =>
  isOverdue(document, now) ? 'Overdue' : statusName(document.status);

/** As much of an invoice as the amount owed reads. */
interface Owing {
  lineItems?: readonly Cost[] | null;
  promo?: Parameters<typeof storedPromo>[0]['promo'];
}

/** The amount owed on an unpaid invoice: its total, less the percent of the code it took. */
export const invoiceAmountOwed = ({ lineItems, promo }: Owing): number =>
  amountOwed(totalOf(lineItems), storedPromo({ promo }));

/**
 * Where an invoice's payment stands, as the server answers it and the
 * invoice page shows it.
 *
 * - `paid`: Stripe collected it or the owner recorded a payment, or Stripe
 *   has the payment ahead of the webhook.
 * - `processing`: Checkout finished but the money has not settled (a bank
 *   debit).
 * - `unpaid`: nothing has been paid.
 * - `checkout`: unpaid, with the Checkout Session to pay through.
 * - `cancelled`: the owner withdrew the invoice; nothing can be paid on it.
 * - `unknown`: no sent invoice carries the token.
 */
export type InvoicePaymentState =
  | { kind: 'paid' }
  | { kind: 'processing' }
  | { kind: 'unpaid' }
  | { kind: 'checkout'; clientSecret: string }
  | { kind: 'cancelled' }
  | { kind: 'unknown' };

/**
 * What an invoice's checkout action answers: the payment state, or a refusal
 * that says nothing about it (not verified, too many attempts, or Stripe or
 * the database is down) with the words to show.
 */
export type InvoicePaymentAnswer = InvoicePaymentState | { kind: 'refused'; message: string };
