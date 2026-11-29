/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node
// react-email renders through Node streams, which happy-dom does not provide.
import { render } from '@react-email/components';

import type { EstimateView, InvoiceView } from '@/lib/invoice-view';

import { EstimateEmail } from './estimate';
import { InvoiceEmail } from './invoice';
import { InvoicePaidOwnerEmail } from './invoice-paid-owner';
import { InvoiceReceiptEmail } from './invoice-receipt';

const FROM = {
  businessName: 'Brave New Org, LLC',
  ownerName: 'Pat Owner',
  phone: '(919) 555-0100',
  email: 'web@example.com',
};

const INVOICE: InvoiceView = {
  number: 'INV-1001',
  status: 'sent',
  from: FROM,
  clientName: 'Casey Client',
  lineItems: [
    { key: 'line-1', description: 'Launch Site, deposit', amount: 1200 },
    { key: 'line-2', description: 'Online booking', amount: 375.5 },
  ],
  total: 1575.5,
  amountOwed: 1575.5,
  overdue: false,
  dateSent: '2026-11-22T20:00:00.000Z',
  dateDue: '2026-11-29T12:00:00.000Z',
};

const WITH_PROMO: InvoiceView = { ...INVOICE, promo: { code: 'TWKWTMC', percent: 20 }, amountOwed: 1260.4 };

const URL = `https://www.example.com/invoice/${'a'.repeat(64)}`;

/** Every piece that is missing from the text: an empty list is a pass, and a failure names what was left out. */
const missingFrom = (text: string, pieces: string[]): string[] => pieces.filter((piece) => !text.includes(piece));

describe('InvoiceEmail', () => {
  const text = (invoice: InvoiceView = INVOICE): Promise<string> =>
    render(<InvoiceEmail invoice={invoice} url={URL} />, { plainText: true });

  it('is headed by the invoice number', async () => {
    expect(await text()).toContain('INVOICE INV-1001');
  });

  // An invoice is from the business, and names the owner as the person to contact.
  it('says who it is from: the business, then the owner, the phone and the email', async () => {
    expect(missingFrom(await text(), ['Brave New Org, LLC', 'Pat Owner', '(919) 555-0100', 'web@example.com'])).toEqual(
      []
    );
  });

  it('says who it bills, and the days it was sent and is due', async () => {
    expect(missingFrom(await text(), ['Casey Client', 'November 22, 2026', 'November 29, 2026'])).toEqual([]);
  });

  it('lists every line item with its cost, to the cent', async () => {
    expect(
      missingFrom(await text(), ['Launch Site, deposit', '$1,200.00', 'Online booking', '$375.50', '$1,575.50'])
    ).toEqual([]);
  });

  it('says what is owed and by when, in a sentence', async () => {
    expect(await text()).toContain('$1,575.50 is due by November 29, 2026.');
  });

  it('names the promo code, what it takes off and what is owed after it', async () => {
    expect(
      missingFrom(await text(WITH_PROMO), [
        'Promo code TWKWTMC, 20% off',
        '−$315.10',
        '$1,260.40 is due by November 29, 2026.',
      ])
    ).toEqual([]);
  });

  it('says nothing of a promo code for an invoice that took none', async () => {
    expect(await text()).not.toContain('Promo code');
  });

  it('links to the invoice page, where it is paid', async () => {
    const html = await render(<InvoiceEmail invoice={INVOICE} url={URL} />);

    expect(html).toContain(`href="${URL}"`);
  });

  it('names the link for what it does', async () => {
    expect(await text()).toContain('View and pay this invoice');
  });

  it('says how to reach the owner with a question', async () => {
    expect(await text()).toContain('Questions? Reply to this email or call Pat Owner at (919) 555-0100.');
  });

  it('names the estimate the invoice was made from', async () => {
    expect(await text({ ...INVOICE, estimateNumber: 'EST-1003' })).toContain('From estimate EST-1003');
  });

  it('is signed with the legal name', async () => {
    expect(await text()).toContain('Brave New Org, LLC · Wake Forest, North Carolina · www.braveneworg.com');
  });
});

describe('EstimateEmail', () => {
  const ESTIMATE: EstimateView = {
    number: 'EST-1003',
    status: 'sent',
    from: FROM,
    clientName: 'Casey Client',
    lineItems: [{ key: 'line-1', description: 'Launch Site', amount: 2400 }],
    total: 2400,
    dateSent: '2026-11-20T18:00:00.000Z',
  };
  const ESTIMATE_URL = `https://www.example.com/estimate/${'b'.repeat(64)}`;
  const text = (): Promise<string> =>
    render(<EstimateEmail estimate={ESTIMATE} url={ESTIMATE_URL} />, { plainText: true });

  it('is headed by the estimate number', async () => {
    expect(await text()).toContain('ESTIMATE EST-1003');
  });

  it('says who it is from and who it is for', async () => {
    expect(missingFrom(await text(), ['Brave New Org, LLC', 'Pat Owner', 'Casey Client', 'November 20, 2026'])).toEqual(
      []
    );
  });

  // Each line and the total are marked as an estimate.
  it('lists what the job is expected to cost, and calls the total an estimate', async () => {
    expect(missingFrom(await text(), ['Launch Site', '$2,400.00', 'Estimated total'])).toEqual([]);
  });

  // Never payable: nothing is owed on it and it has no date due.
  it('says outright that it is not a bill', async () => {
    expect(await text()).toContain('This is an estimate, not a bill: nothing is owed on it.');
  });

  it('never speaks of a date due or of paying', async () => {
    const body = await text();

    expect(['due by', 'Amount owed', 'pay this'].filter((words) => body.includes(words))).toEqual([]);
  });

  // The client says yes to the owner, not to the site.
  it('asks the client to answer the owner to go ahead', async () => {
    expect(await text()).toContain('To go ahead, reply to this email or call Pat Owner at (919) 555-0100.');
  });

  it('links to the estimate’s own page', async () => {
    const html = await render(<EstimateEmail estimate={ESTIMATE} url={ESTIMATE_URL} />);

    expect(html).toContain(`href="${ESTIMATE_URL}"`);
  });
});

describe('InvoiceReceiptEmail', () => {
  const PAID: InvoiceView = {
    ...WITH_PROMO,
    status: 'paid',
    payment: { method: 'check', paidAt: '2026-11-27T12:00:00.000Z', amount: 1260.4 },
  };
  const text = (invoice: InvoiceView = PAID): Promise<string> =>
    render(<InvoiceReceiptEmail invoice={invoice} url={URL} />, { plainText: true });

  it('is headed as a receipt for the invoice', async () => {
    expect(await text()).toContain('RECEIPT FOR INVOICE INV-1001');
  });

  // The invoice number, the amount and the date.
  it('says what was received, for which invoice, when and how', async () => {
    expect(await text()).toContain(
      'We received $1,260.40 for invoice INV-1001 on November 27, 2026, paid by check. Thank you.'
    );
  });

  it('says a payment Stripe collected was paid online', async () => {
    const online: InvoiceView = {
      ...PAID,
      payment: { method: 'stripe', paidAt: '2026-11-27T21:30:00.000Z', amount: 1260.4 },
    };

    expect(await text(online)).toContain('on November 27, 2026, paid online.');
  });

  it('says the invoice is paid in full', async () => {
    expect(await text()).toContain('Invoice INV-1001 is paid in full.');
  });

  it('is addressed to the client it billed', async () => {
    expect(await text()).toContain('Casey Client');
  });

  it('links to the invoice page, which now says paid', async () => {
    const html = await render(<InvoiceReceiptEmail invoice={PAID} url={URL} />);

    expect(html).toContain(`href="${URL}"`);
  });
});

describe('InvoicePaidOwnerEmail', () => {
  const PAID: InvoiceView = {
    ...WITH_PROMO,
    status: 'paid',
    payment: { method: 'stripe', paidAt: '2026-11-27T21:30:00.000Z', amount: 1260.4 },
  };
  const text = (props: Partial<Parameters<typeof InvoicePaidOwnerEmail>[0]> = {}): Promise<string> =>
    render(<InvoicePaidOwnerEmail invoice={PAID} amount={1260.4} paidAt="2026-11-27T21:30:00.000Z" {...props} />, {
      plainText: true,
    });

  it('tells the owner which invoice Stripe collected, from whom and for how much', async () => {
    expect(await text()).toContain(
      'Casey Client paid $1,260.40 for invoice INV-1001 through Stripe on November 27, 2026.'
    );
  });

  it('says the invoice is marked paid and the client has their receipt', async () => {
    expect(await text()).toContain('The invoice is marked paid, and the client has been emailed a receipt.');
  });

  it('names the promo code the invoice took', async () => {
    expect(await text()).toContain('Promo code TWKWTMC, 20% off');
  });

  // Two writers can turn an invoice paid. When Stripe collects one the owner had already recorded as paid, or
  // had cancelled, the money is real and the invoice is left alone: the owner is told to sort it out.
  it('warns when Stripe collected an invoice that was already recorded as paid', async () => {
    expect(await text({ conflict: 'paid' })).toContain(
      'Stripe collected $1,260.40 from Casey Client for invoice INV-1001 on November 27, 2026, but the invoice was already recorded as paid. It was left as it was. The client has paid twice: refund this payment in Stripe.'
    );
  });

  it('warns when Stripe collected an invoice that had been cancelled', async () => {
    expect(await text({ conflict: 'cancelled' })).toContain(
      'Stripe collected $1,260.40 from Casey Client for invoice INV-1001 on November 27, 2026, but the invoice had been cancelled. It was left as it was. Refund this payment in Stripe, or agree with the client what it pays for.'
    );
  });

  it('claims no receipt was sent when the invoice was left as it was', async () => {
    expect(await text({ conflict: 'paid' })).not.toContain('has been emailed a receipt');
  });
});
