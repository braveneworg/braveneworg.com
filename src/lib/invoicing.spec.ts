/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import {
  dateDueAfter,
  estimateNumber,
  FIRST_NUMBER,
  invoiceAmountOwed,
  invoiceNumber,
  isOverdue,
  isWholeCents,
  paidHow,
  standingOf,
  totalOf,
} from './invoicing';

describe('totalOf', () => {
  it('sums the costs of the line items', () => {
    expect(totalOf([{ amount: 1200 }, { amount: 300.5 }])).toBe(1500.5);
  });

  // 0.1 + 0.2 is 0.30000000000000004 in floating point.
  it('adds in cents, so the total is never a fraction of one', () => {
    expect(totalOf([{ amount: 0.1 }, { amount: 0.2 }])).toBe(0.3);
  });

  it('is nothing for a document with no line items', () => {
    expect([totalOf([]), totalOf(null), totalOf(undefined)]).toEqual([0, 0, 0]);
  });

  it('counts a line with no cost yet as nothing', () => {
    expect(totalOf([{ amount: 400 }, { amount: null }, {}])).toBe(400);
  });
});

describe('isWholeCents', () => {
  it.each([0, 1200, 300.5, 19.99])('takes %s, an amount in dollars and cents', (amount) => {
    expect(isWholeCents(amount)).toBe(true);
  });

  it.each([-1, 0.001, 19.999, Number.NaN, Number.POSITIVE_INFINITY])('refuses %s', (amount) => {
    expect(isWholeCents(amount)).toBe(false);
  });
});

describe('document numbers', () => {
  it('both runs start at 1001', () => {
    expect(FIRST_NUMBER).toBe(1001);
  });

  it('writes an invoice number with its own prefix', () => {
    expect(invoiceNumber(1001)).toBe('INV-1001');
  });

  it('writes an estimate number with its own prefix', () => {
    expect(estimateNumber(1042)).toBe('EST-1042');
  });
});

describe('dateDueAfter', () => {
  it('is seven days after the day the invoice was sent', () => {
    expect(dateDueAfter('2026-11-22T20:00:00.000Z')).toBe('2026-11-29T12:00:00.000Z');
  });

  // Sent at 10:30 in the evening of the 22nd in Wake Forest, which UTC already calls the 23rd.
  it('counts from the day it was sent in Wake Forest', () => {
    expect(dateDueAfter('2026-11-23T03:30:00.000Z')).toBe('2026-11-29T12:00:00.000Z');
  });
});

describe('isOverdue', () => {
  const sent = { status: 'sent', dateDue: '2026-11-29T12:00:00.000Z' } as const;

  it('is not overdue on the day it is due, to the last minute of that day', () => {
    // 11:59 in the evening of the 29th on the US east coast.
    expect(isOverdue(sent, '2026-11-30T04:59:00.000Z')).toBe(false);
  });

  it('is overdue once the day it was due has passed', () => {
    // One minute past midnight on the 30th on the US east coast.
    expect(isOverdue(sent, '2026-11-30T05:01:00.000Z')).toBe(true);
  });

  it.each(['draft', 'paid', 'cancelled'] as const)('is never overdue while %s', (status) => {
    expect(isOverdue({ ...sent, status }, '2027-01-01T00:00:00.000Z')).toBe(false);
  });

  it('is not overdue without a date due', () => {
    expect(isOverdue({ status: 'sent', dateDue: null }, '2027-01-01T00:00:00.000Z')).toBe(false);
  });
});

describe('standingOf', () => {
  const now = '2026-12-05T15:00:00.000Z';

  it.each([
    ['draft', 'Draft'],
    ['paid', 'Paid'],
    ['cancelled', 'Cancelled'],
  ] as const)('says a %s document is %s', (status, standing) => {
    expect(standingOf({ status, dateDue: '2026-11-29T12:00:00.000Z' }, now)).toBe(standing);
  });

  it('says a sent invoice is Sent until its date due has passed', () => {
    expect(standingOf({ status: 'sent', dateDue: '2026-12-05T12:00:00.000Z' }, now)).toBe('Sent');
  });

  it('says a sent invoice past its date due is Overdue', () => {
    expect(standingOf({ status: 'sent', dateDue: '2026-12-04T12:00:00.000Z' }, now)).toBe('Overdue');
  });

  it('says a new document, which has no status yet, is a Draft', () => {
    expect(standingOf({}, now)).toBe('Draft');
  });
});

describe('invoiceAmountOwed', () => {
  const lineItems = [{ amount: 1200 }, { amount: 300 }];

  it('is the total for an invoice that took no promo code', () => {
    expect(invoiceAmountOwed({ lineItems })).toBe(1500);
  });

  it('is the total less the percent of the code the invoice took', () => {
    expect(invoiceAmountOwed({ lineItems, promo: { code: 'TWKWTMC', percent: 20 } })).toBe(1200);
  });

  // Stripe rounds the discount to a cent, and the site's number has to match the receipt.
  it('rounds the discount to a cent as Stripe does', () => {
    expect(invoiceAmountOwed({ lineItems: [{ amount: 99.99 }], promo: { code: 'THKWTMC', percent: 33 } })).toBe(66.99);
  });
});

describe('paidHow', () => {
  // Stripe takes cards, wallets and bank debits, so its payments are "online" and never "by card".
  it.each([
    ['stripe', 'online'],
    ['check', 'by check'],
    ['bank-transfer', 'by bank transfer'],
    ['cash', 'in cash'],
  ] as const)('says a payment through %s was paid %s', (method, how) => {
    expect(paidHow(method)).toBe(how);
  });
});
