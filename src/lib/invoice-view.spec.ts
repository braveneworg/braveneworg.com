/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Estimate, Invoice } from '@/payload-types';

import { estimateSending, estimateView, invoiceSending, invoiceView, senderFrom } from './invoice-view';

const SENDER = {
  businessName: 'Brave New Org, LLC',
  ownerName: 'Pat Owner',
  phone: '(919) 555-0100',
  email: 'web@example.com',
};

const DRAFT: Invoice = {
  id: 'i1',
  number: 'INV-1001',
  token: 'a'.repeat(64),
  clientName: 'Casey Client',
  clientEmail: 'casey@example.com',
  lineItems: [
    { id: 'l1', description: 'Launch Site, deposit', amount: 1200, timeSpent: 6.5 },
    { id: 'l2', description: 'Online booking', amount: 375.5, timeSpent: null },
  ],
  status: 'draft',
  updatedAt: '2026-11-22T15:00:00.000Z',
  createdAt: '2026-11-22T15:00:00.000Z',
};

const SENT: Invoice = {
  ...DRAFT,
  status: 'sent',
  dateSent: '2026-11-22T20:00:00.000Z',
  dateDue: '2026-11-29T12:00:00.000Z',
  from: SENDER,
};

const NOW = '2026-11-25T15:00:00.000Z';

describe('invoiceSending', () => {
  it('stamps the moment it was sent and who it is from, as Site settings read then', () => {
    expect(invoiceSending(DRAFT, { now: '2026-11-22T20:00:00.000Z', sender: SENDER })).toMatchObject({
      dateSent: '2026-11-22T20:00:00.000Z',
      from: SENDER,
    });
  });

  // Net 7 (business plan).
  it('makes it due seven days after the day it is sent', () => {
    expect(invoiceSending(DRAFT, { now: '2026-11-22T20:00:00.000Z', sender: SENDER }).dateDue).toBe(
      '2026-11-29T12:00:00.000Z'
    );
  });

  it('keeps the day the owner set before sending', () => {
    const sending = invoiceSending(
      { ...DRAFT, dateDue: '2026-12-15T12:00:00.000Z' },
      { now: '2026-11-22T20:00:00.000Z', sender: SENDER }
    );

    expect(sending.dateDue).toBe('2026-12-15T12:00:00.000Z');
  });

  // The Redemption: the percent is fixed when the owner sends the invoice with a code on it.
  it('fixes the promo code the owner placed, at the percent it is worth then', () => {
    const sending = invoiceSending(DRAFT, {
      now: '2026-11-22T20:00:00.000Z',
      sender: SENDER,
      promo: { code: 'TWKWTMC', percent: 20 },
    });

    expect(sending.promo).toEqual({ code: 'TWKWTMC', percent: 20 });
  });

  it('takes no promo code for an invoice the owner placed none on', () => {
    expect(invoiceSending(DRAFT, { now: NOW, sender: SENDER })).not.toHaveProperty('promo');
  });
});

describe('estimateSending', () => {
  // An estimate has a date sent and no date due, and takes no promo code.
  it('stamps the moment it was sent and who it is from, and nothing about paying', () => {
    expect(estimateSending({ now: '2026-11-22T20:00:00.000Z', sender: SENDER })).toEqual({
      dateSent: '2026-11-22T20:00:00.000Z',
      from: SENDER,
    });
  });
});

describe('invoiceView', () => {
  it('shows the number, who it is from and who it bills', () => {
    expect(invoiceView(SENT, NOW)).toMatchObject({
      number: 'INV-1001',
      from: SENDER,
      clientName: 'Casey Client',
      status: 'sent',
    });
  });

  it('shows each line item as what was done and what it costs', () => {
    expect(invoiceView(SENT, NOW).lineItems).toEqual([
      { key: 'line-1', description: 'Launch Site, deposit', amount: 1200 },
      { key: 'line-2', description: 'Online booking', amount: 375.5 },
    ]);
  });

  // Two lines may read alike, and the stored row's id stays in the database: a line is told apart by its place.
  it('gives each line a key of its own, from its place in the list', () => {
    const twice = { ...SENT, lineItems: [SENT.lineItems[0], SENT.lineItems[0]].filter((line) => line !== undefined) };

    expect(invoiceView(twice, NOW).lineItems.map(({ key }) => key)).toEqual(['line-1', 'line-2']);
  });

  // The business plan: no hourly work on this brand. Nothing a client is shown states or implies a rate.
  it('never carries the time spent', () => {
    expect(JSON.stringify(invoiceView(SENT, NOW))).not.toContain('timeSpent');
  });

  // The client's address is where the document went; the page a link opens has no need to repeat it.
  it('never carries the client’s email, the token or the document id', () => {
    const shown = JSON.stringify(invoiceView(SENT, NOW));

    expect(['casey@example.com', DRAFT.token, '"i1"'].filter((secret) => shown.includes(String(secret)))).toEqual([]);
  });

  it('shows the total, and the same amount owed when the invoice took no promo code', () => {
    expect(invoiceView(SENT, NOW)).toMatchObject({ total: 1575.5, amountOwed: 1575.5 });
  });

  it('shows the promo code the invoice took and the amount owed after it', () => {
    const view = invoiceView({ ...SENT, promo: { code: 'TWKWTMC', percent: 20 } }, NOW);

    expect({ promo: view.promo, total: view.total, amountOwed: view.amountOwed }).toEqual({
      promo: { code: 'TWKWTMC', percent: 20 },
      total: 1575.5,
      amountOwed: 1260.4,
    });
  });

  it('shows the dates it was sent and is due', () => {
    expect(invoiceView(SENT, NOW)).toMatchObject({
      dateSent: '2026-11-22T20:00:00.000Z',
      dateDue: '2026-11-29T12:00:00.000Z',
    });
  });

  it('is not overdue before its date due has passed', () => {
    expect(invoiceView(SENT, NOW).overdue).toBe(false);
  });

  it('is overdue once its date due has passed unpaid', () => {
    expect(invoiceView(SENT, '2026-12-01T15:00:00.000Z').overdue).toBe(true);
  });

  it('shows how and when a paid invoice was paid, and for how much', () => {
    const paid: Invoice = {
      ...SENT,
      status: 'paid',
      payment: { method: 'check', paidAt: '2026-11-27T12:00:00.000Z', amount: 1575.5, checkoutSessionId: 'cs_1' },
    };

    expect(invoiceView(paid, NOW).payment).toEqual({
      method: 'check',
      paidAt: '2026-11-27T12:00:00.000Z',
      amount: 1575.5,
    });
  });

  it('shows no payment for an invoice that is not paid', () => {
    expect(invoiceView({ ...SENT, payment: { checkoutSessionId: 'cs_1' } }, NOW)).not.toHaveProperty('payment');
  });

  it('names the estimate it was made from', () => {
    const estimate = { id: 'e1', number: 'EST-1003' } as Estimate;

    expect(invoiceView({ ...SENT, estimate }, NOW).estimateNumber).toBe('EST-1003');
  });

  it('names no estimate for an invoice written on its own', () => {
    expect(invoiceView(SENT, NOW)).not.toHaveProperty('estimateNumber');
  });

  it('shows empty words, never a crash, for a document that was stamped with nothing', () => {
    expect(invoiceView({ ...DRAFT, number: null }, NOW)).toMatchObject({
      number: '',
      from: { businessName: '', ownerName: '', phone: '', email: '' },
    });
  });
});

describe('estimateView', () => {
  const ESTIMATE: Estimate = {
    id: 'e1',
    number: 'EST-1003',
    token: 'b'.repeat(64),
    clientName: 'Casey Client',
    clientEmail: 'casey@example.com',
    lineItems: [{ id: 'l1', description: 'Launch Site', amount: 2400, timeSpent: 12 }],
    status: 'sent',
    dateSent: '2026-11-20T18:00:00.000Z',
    from: SENDER,
    updatedAt: '',
    createdAt: '',
  };

  it('shows the number, who it is from, who it is for, its lines and its total', () => {
    expect(estimateView(ESTIMATE)).toEqual({
      number: 'EST-1003',
      status: 'sent',
      from: SENDER,
      clientName: 'Casey Client',
      lineItems: [{ key: 'line-1', description: 'Launch Site', amount: 2400 }],
      total: 2400,
      dateSent: '2026-11-20T18:00:00.000Z',
    });
  });

  it('never carries the time spent', () => {
    expect(JSON.stringify(estimateView(ESTIMATE))).not.toContain('timeSpent');
  });
});

describe('senderFrom', () => {
  const SETTINGS = {
    id: 's1',
    businessName: 'Brave New Org, LLC',
    ownerName: 'Pat Owner',
    description: 'Websites for local service businesses.',
    phone: '(919) 555-0100',
    email: 'web@example.com',
    locality: 'Wake Forest',
    region: 'NC',
  };

  // The business name, then the owner's name, then the phone and the public email.
  it('reads who a document is from out of Site settings, and nothing else', () => {
    expect(senderFrom(SETTINGS)).toEqual(SENDER);
  });

  it('leaves the owner’s name empty until the owner has filled it in', () => {
    expect(senderFrom({ ...SETTINGS, ownerName: null }).ownerName).toBe('');
  });
});
