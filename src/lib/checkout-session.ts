/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type Stripe from 'stripe';

/**
 * Where a payment stands before anything is opened or refused: paid,
 * finished at Checkout with the money still on its way (a bank debit), or
 * not paid. The audit's fee and an invoice are both read this way.
 */
export type SettledKind = 'paid' | 'processing' | 'unpaid';

/** What a paid Checkout Session collected, as the webhook confirms it and a payable stores it. */
export interface ConfirmedPayment {
  checkoutSessionId: string;
  paymentIntentId: string;
  customerId: string;
  /** US dollars, as Stripe totalled it. */
  amount: number;
  /** ISO 8601. */
  paidAt: string;
}

/** Stripe's view of a Checkout Session, read only. Recording a payment is the webhook's. */
export const sessionKind = (session: Stripe.Checkout.Session): SettledKind => {
  if (session.payment_status === 'paid') {
    return 'paid';
  }

  return session.status === 'complete' ? 'processing' : 'unpaid';
};
