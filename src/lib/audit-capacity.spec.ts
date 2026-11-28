/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import {
  auditLimitOf,
  auditsFull,
  DEFAULT_AUDIT_LIMIT,
  DEFAULT_FULL_HEADING,
  DEFAULT_FULL_MESSAGE,
  holdsAuditSlot,
  SLOT_HELD,
  standingLine,
  validateAuditLimit,
} from './audit-capacity';

const PAID_AT = '2026-11-08T17:05:00.000Z';

describe('holdsAuditSlot', () => {
  // Decision: a slot is held by a Paid Audit the owner has not delivered yet.
  it.each(['new', 'contacted'] as const)('holds a slot for a Paid Audit whose status is %s', (status) => {
    expect(holdsAuditSlot({ status, payment: { paidAt: PAID_AT } })).toBe(true);
  });

  // Decision: the existing statuses free the slot; there is no "audited" field.
  it.each(['audit-sent', 'won', 'lost'] as const)('frees the slot once the status is %s', (status) => {
    expect(holdsAuditSlot({ status, payment: { paidAt: PAID_AT } })).toBe(false);
  });

  // Decision: unpaid and unverified requests hold nothing, so junk cannot close the form.
  it.each([
    ['no payment group', { status: 'new' as const }],
    ['a payment group without a date', { status: 'new' as const, payment: { paidAt: null } }],
    ['an open Checkout Session only', { status: 'contacted' as const, payment: { checkoutSessionId: 'cs_1' } }],
  ])('holds no slot for an unpaid request with %s', (_name, request) => {
    expect(holdsAuditSlot(request)).toBe(false);
  });

  it('holds no slot for a paid request that carries no status', () => {
    expect(holdsAuditSlot({ payment: { paidAt: PAID_AT } })).toBe(false);
  });

  it.each([null, undefined])('holds no slot for %s, a document that is not there', (request) => {
    expect(holdsAuditSlot(request)).toBe(false);
  });
});

describe('SLOT_HELD', () => {
  // The count and `holdsAuditSlot` are one rule said twice: a date later than
  // the epoch is how a query says "paid" without matching a stored null.
  it('counts requests paid at some date whose status is New or Contacted', () => {
    expect(SLOT_HELD).toEqual({
      and: [
        { 'payment.paidAt': { greater_than: '1970-01-01T00:00:00.000Z' } },
        { status: { in: ['new', 'contacted'] } },
      ],
    });
  });
});

describe('auditsFull', () => {
  it('is open while a slot is free', () => {
    expect(auditsFull({ held: 4, limit: 5 })).toBe(false);
  });

  it('is full when every slot is held', () => {
    expect(auditsFull({ held: 5, limit: 5 })).toBe(true);
  });

  // The card-form overlap can take one more than the limit; a lowered limit can leave more.
  it('is full when more are held than the limit', () => {
    expect(auditsFull({ held: 6, limit: 5 })).toBe(true);
  });

  // Decision: zero closes audits.
  it('is full at a limit of 0 with nothing held', () => {
    expect(auditsFull({ held: 0, limit: 0 })).toBe(true);
  });
});

describe('auditLimitOf', () => {
  it('starts at five', () => {
    expect(DEFAULT_AUDIT_LIMIT).toBe(5);
  });

  it.each([0, 1, 12])('keeps %d, a whole number of zero or more', (limit) => {
    expect(auditLimitOf(limit)).toBe(limit);
  });

  // A limit that is not a count would open or close audits by accident; the default is the owner's starting point.
  it.each([undefined, null, -1, 2.5, Number.NaN])('reads %s as the default', (limit) => {
    expect(auditLimitOf(limit)).toBe(5);
  });
});

describe('validateAuditLimit', () => {
  const validate = (value: unknown): string | true =>
    validateAuditLimit(value as number, {} as Parameters<typeof validateAuditLimit>[1]) as string | true;

  // Unlike a price, zero is a setting: it is how the owner closes audits.
  it.each([0, 1, 5, 40])('accepts %d', (value) => {
    expect(validate(value)).toBe(true);
  });

  it.each([-1, 1.5, undefined, null, '5'])('refuses %s', (value) => {
    expect(validate(value)).toBe('Enter a whole number, 0 or more. 0 closes audits.');
  });
});

describe('standingLine', () => {
  it('says how many slots are taken while audits are open', () => {
    expect(standingLine({ held: 3, limit: 5 })).toBe('3 of 5 slots taken. Audits are open.');
  });

  it('says audits are full when every slot is taken', () => {
    expect(standingLine({ held: 5, limit: 5 })).toBe('5 of 5 slots taken. Audits are full.');
  });

  it('shows the overlap honestly when more are held than the limit', () => {
    expect(standingLine({ held: 6, limit: 5 })).toBe('6 of 5 slots taken. Audits are full.');
  });

  it('writes one slot in the singular', () => {
    expect(standingLine({ held: 0, limit: 1 })).toBe('0 of 1 slot taken. Audits are open.');
  });

  it('says audits are closed at a limit of 0, with what is still in hand', () => {
    expect(standingLine({ held: 2, limit: 0 })).toBe('Audits are closed: the limit is 0. 2 slots still taken.');
  });
});

describe('the default wording', () => {
  // Decision: reopening is by hand, so the message promises a person, not an automatic email.
  it('says audits are full and what leaving an email gets', () => {
    expect({ heading: DEFAULT_FULL_HEADING, message: DEFAULT_FULL_MESSAGE }).toEqual({
      heading: 'Audits are full right now',
      message: 'Every audit slot is taken. Leave your email and we’ll get in touch when one opens.',
    });
  });
});
