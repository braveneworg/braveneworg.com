/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen, within } from '@testing-library/react';

import type { InvoiceView } from '@/lib/invoice-view';

import { InvoiceDetail } from './invoice-detail';

vi.mock('./invoice-payment', () => ({
  InvoicePayment: (props: object) => <div data-testid="payment" data-props={JSON.stringify(props)} />,
}));
vi.mock('./print-button', () => ({ PrintButton: () => <button type="button">Print or save as PDF</button> }));

const TOKEN = 'a'.repeat(64);
const FROM = {
  businessName: 'Brave New Org, LLC',
  ownerName: 'Pat Owner',
  phone: '(919) 555-0100',
  email: 'web@example.com',
};
const SENT: InvoiceView = {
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
const WITH_PROMO: InvoiceView = { ...SENT, promo: { code: 'TWKWTMC', percent: 20 }, amountOwed: 1260.4 };
const CHECKOUT = {
  token: TOKEN,
  publishableKey: 'pk_test_placeholder',
  turnstileSiteKey: '1x00000000000000000000AA',
  nonce: 'nonce-1',
};

/** The words beside the heading: where the invoice stands. */
const standingWords = (): string | null | undefined =>
  screen.getByRole('heading', { level: 1 }).closest('header')?.querySelector(':scope > p')?.textContent;

const paymentProps = (): object => JSON.parse(screen.getByTestId('payment').dataset.props ?? '{}') as object;

describe('InvoiceDetail', () => {
  it('draws the invoice: its number, who it bills, its dates and its line items', () => {
    render(<InvoiceDetail invoice={SENT} standing="unpaid" checkout={CHECKOUT} />);

    expect({
      heading: screen.getByRole('heading', { level: 1 }).textContent,
      client: within(screen.getByRole('region', { name: 'Bill to' })).getByText('Casey Client').tagName,
      dates: [...document.querySelectorAll('time')].map((time) => time.textContent),
      rows: screen.getAllByRole('row').length,
    }).toEqual({
      heading: 'Invoice INV-1001',
      client: 'P',
      dates: ['November 22, 2026', 'November 29, 2026'],
      // The head, two line items and the total.
      rows: 4,
    });
  });

  it('names the estimate the invoice was made from', () => {
    render(<InvoiceDetail invoice={{ ...SENT, estimateNumber: 'EST-1003' }} standing="unpaid" checkout={CHECKOUT} />);

    expect(screen.getByText('From estimate EST-1003').tagName).toBe('P');
  });

  it('shows the promo code the invoice took, its discount and the amount owed', () => {
    render(<InvoiceDetail invoice={WITH_PROMO} standing="unpaid" checkout={CHECKOUT} />);

    expect(
      [...(screen.getByRole('table').querySelector('tfoot')?.querySelectorAll('tr') ?? [])].map(
        (row) => row.textContent
      )
    ).toEqual(['Total$1,575.50', 'Promo code TWKWTMC, 20% off−$315.10', 'Amount owed$1,260.40']);
  });

  it('offers to print the invoice, which is how a client keeps a copy', () => {
    render(<InvoiceDetail invoice={SENT} standing="unpaid" checkout={CHECKOUT} />);

    expect(screen.getByRole('button', { name: 'Print or save as PDF' }).tagName).toBe('BUTTON');
  });

  describe('while it is unpaid', () => {
    it('says when it is due, beside the heading and in a sentence', () => {
      render(<InvoiceDetail invoice={SENT} standing="unpaid" checkout={CHECKOUT} />);

      expect({
        standing: standingWords(),
        sentence: within(screen.getByRole('region', { name: 'Payment' })).getByText(
          '$1,575.50 is due by November 29, 2026.'
        ).tagName,
      }).toEqual({ standing: 'Due November 29, 2026', sentence: 'P' });
    });

    // Overdue: the admin says so and the invoice page still takes payment. Nothing is added to the total.
    it('says it is overdue once its date due has passed, and still takes payment', () => {
      render(<InvoiceDetail invoice={{ ...SENT, overdue: true }} standing="unpaid" checkout={CHECKOUT} />);

      expect({
        standing: standingWords(),
        sentence: screen.getByText('$1,575.50 was due on November 29, 2026.').tagName,
        payment: screen.getByTestId('payment').tagName,
      }).toEqual({ standing: 'Overdue', sentence: 'P', payment: 'DIV' });
    });

    it('hands the pay panel the invoice’s token, number and amount owed, and what Stripe and Turnstile need', () => {
      render(<InvoiceDetail invoice={WITH_PROMO} standing="unpaid" checkout={CHECKOUT} />);

      expect(paymentProps()).toEqual({
        token: TOKEN,
        number: 'INV-1001',
        amountOwed: 1260.4,
        takesPromoCode: false,
        publishableKey: 'pk_test_placeholder',
        turnstileSiteKey: '1x00000000000000000000AA',
        nonce: 'nonce-1',
      });
    });

    // An invoice takes one code at most: the field is offered only while it holds none.
    it('lets the client enter a promo code only while the invoice holds none', () => {
      render(<InvoiceDetail invoice={SENT} standing="unpaid" checkout={CHECKOUT} />);

      expect(paymentProps()).toMatchObject({ takesPromoCode: true });
    });

    // A page never fails for want of Stripe: it says how to reach the owner instead.
    it('says online payment is unavailable, and who to call, when Stripe is not set up', () => {
      render(<InvoiceDetail invoice={SENT} standing="unpaid" />);

      expect({
        alert: screen.getByRole('alert').textContent,
        payment: screen.queryByTestId('payment'),
      }).toEqual({
        alert: 'Online payment is unavailable right now. Call Pat Owner at (919) 555-0100 to pay another way.',
        payment: null,
      });
    });
  });

  describe('once it is paid', () => {
    const PAID: InvoiceView = {
      ...SENT,
      status: 'paid',
      payment: { method: 'check', paidAt: '2026-11-27T12:00:00.000Z', amount: 1575.5 },
    };

    it('says it is paid, how and when, and stops asking for payment', () => {
      render(<InvoiceDetail invoice={PAID} standing="paid" checkout={CHECKOUT} />);

      expect({
        standing: standingWords(),
        note: screen.getByRole('status').textContent,
        payment: screen.queryByTestId('payment'),
      }).toEqual({
        standing: 'Paid',
        note: 'Paid in full: $1,575.50 on November 27, 2026, by check. Thank you.',
        payment: null,
      });
    });

    // Stripe can have the payment seconds before the webhook writes it onto the invoice.
    it('says it is paid, without the details, when Stripe has the payment ahead of the invoice', () => {
      render(<InvoiceDetail invoice={SENT} standing="paid" checkout={CHECKOUT} />);

      expect({ standing: standingWords(), note: screen.getByRole('status').textContent }).toEqual({
        standing: 'Paid',
        note: 'Paid. Thank you. Your receipt is on its way by email.',
      });
    });
  });

  it('says a payment is on its way while the money settles, and takes no second one', () => {
    render(<InvoiceDetail invoice={SENT} standing="processing" checkout={CHECKOUT} />);

    expect({
      standing: standingWords(),
      note: screen.getByRole('status').textContent,
      payment: screen.queryByTestId('payment'),
    }).toEqual({
      standing: 'Payment on its way',
      note: 'Your payment is on its way. We’ll email your receipt as soon as it is confirmed.',
      payment: null,
    });
  });

  // Its page stays and says so, and nothing can be paid on it.
  it('says a cancelled invoice is cancelled, and takes no payment', () => {
    render(<InvoiceDetail invoice={{ ...SENT, status: 'cancelled' }} standing="cancelled" checkout={CHECKOUT} />);

    expect({
      standing: standingWords(),
      note: screen.getByRole('status').textContent,
      payment: screen.queryByTestId('payment'),
    }).toEqual({
      standing: 'Cancelled',
      note: 'This invoice was cancelled. Nothing is owed on it, and nothing can be paid on it. Questions? Call Pat Owner at (919) 555-0100.',
      payment: null,
    });
  });

  // A signed-in admin's preview of a draft: the document the client will get, and nothing to pay with.
  it('says a draft is a preview only the owner can see, and takes no payment', () => {
    render(<InvoiceDetail invoice={{ ...SENT, status: 'draft' }} standing="draft" checkout={CHECKOUT} />);

    expect({
      standing: standingWords(),
      note: screen.getByRole('status').textContent,
      payment: screen.queryByTestId('payment'),
    }).toEqual({
      standing: 'Draft preview',
      note: 'This is a preview. INV-1001 has not been sent, and only you, signed in to the admin, can open this page. Casey Client will see it as it is drawn here, with a button to pay $1,575.50.',
      payment: null,
    });
  });
});
