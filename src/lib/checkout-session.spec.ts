/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type Stripe from 'stripe';

import { sessionKind } from './checkout-session';

const session = (fields: Partial<Stripe.Checkout.Session>): Stripe.Checkout.Session =>
  fields as Stripe.Checkout.Session;

describe('sessionKind', () => {
  it('is paid once Stripe has the money', () => {
    expect(sessionKind(session({ status: 'complete', payment_status: 'paid' }))).toBe('paid');
  });

  // A bank debit: Checkout is finished and the money has not settled.
  it('is processing when Checkout finished and the money has not settled', () => {
    expect(sessionKind(session({ status: 'complete', payment_status: 'unpaid' }))).toBe('processing');
  });

  it.each(['open', 'expired'] as const)('is unpaid while the session is %s', (status) => {
    expect(sessionKind(session({ status, payment_status: 'unpaid' }))).toBe('unpaid');
  });
});
