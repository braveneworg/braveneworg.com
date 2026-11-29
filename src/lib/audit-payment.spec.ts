/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { amountOwed, isPaid, PAID } from './audit-payment';

const PAID_AT = '2026-11-08T17:05:00.000Z';

describe('isPaid', () => {
  // Decision: only the webhook's write makes a request paid, and the date is that write.
  it('is true for a request the webhook gave a payment date', () => {
    expect(isPaid({ payment: { paidAt: PAID_AT } })).toBe(true);
  });

  it.each([
    ['no payment group', {}],
    ['a payment group without a date', { payment: { paidAt: null } }],
    ['an open Checkout Session only', { payment: { checkoutSessionId: 'cs_1' } }],
  ])('is false for a request with %s', (_name, request) => {
    expect(isPaid(request)).toBe(false);
  });

  it.each([null, undefined])('is false for %s, a document that is not there', (request) => {
    expect(isPaid(request)).toBe(false);
  });
});

describe('PAID', () => {
  // The same rule as `isPaid`, for the database: a date later than the
  // epoch is how a query says "paid" without matching a stored null.
  it('asks for requests paid at some date', () => {
    expect(PAID).toEqual({ 'payment.paidAt': { greater_than: '1970-01-01T00:00:00.000Z' } });
  });
});

describe('amountOwed', () => {
  it('is the audit price for a request stored without a promo code', () => {
    expect(amountOwed(250)).toBe(250);
  });

  // ADR 0002: the percent was fixed at submission; the price is the one read now.
  it('is the price less the percent the promo code fixed', () => {
    expect(amountOwed(250, { percent: 33 })).toBe(167.5);
  });

  // Stripe rounds the discount to a cent, so the site's number matches the receipt.
  it('rounds the discount to a cent, as Stripe does', () => {
    expect(amountOwed(199, { percent: 33 })).toBe(133.33);
  });
});
