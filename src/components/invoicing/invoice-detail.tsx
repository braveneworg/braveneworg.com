/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ReactNode } from 'react';

import { formatDate } from '@/lib/format-date';
import { formatUsdExact } from '@/lib/format-usd';
import type { InvoiceView } from '@/lib/invoice-view';
import { paidHow } from '@/lib/invoicing';
import type { InvoicePageStanding } from '@/lib/services/DocumentPageService';

import { DocumentLines, DocumentSheet } from './document-sheet';
import { InvoicePayment } from './invoice-payment';
import { PrintButton } from './print-button';

/** What the pay button needs. Plain values: a server page passes them. */
export interface InvoiceCheckoutSettings {
  /** The invoice's token. */
  token: string;
  publishableKey: string;
  turnstileSiteKey: string;
  /** The request's CSP nonce, for the Turnstile script. */
  nonce?: string;
}

interface InvoiceDetailProps {
  invoice: InvoiceView;
  /** A draft being previewed, a cancelled invoice, or where a sent one's payment stands. */
  standing: InvoicePageStanding;
  /** Absent when Stripe or Turnstile is not set up: the page then says how to reach the owner. */
  checkout?: InvoiceCheckoutSettings;
}

const day = (isoDate: string | undefined): string => (isoDate ? formatDate(isoDate) : '');

/** Where the invoice stands, in the few words beside its heading. */
const standingWords = ({ overdue, dateDue }: InvoiceView, standing: InvoicePageStanding): string => {
  switch (standing) {
    case 'draft':
      return 'Draft preview';
    case 'cancelled':
      return 'Cancelled';
    case 'paid':
      return 'Paid';
    case 'processing':
      return 'Payment on its way';
    case 'unpaid':
      return overdue ? 'Overdue' : `Due ${day(dateDue)}`;
  }
};

/** A note about where the invoice stands, read out when the page is drawn again after a payment. */
const Note = ({ children }: { children: ReactNode }) => (
  <output className="bg-tint text-ink block rounded-lg p-5 font-semibold print:border print:bg-white">
    {children}
  </output>
);

const PROCESSING = 'Your payment is on its way. We’ll email your receipt as soon as it is confirmed.';
const PAID_AHEAD = 'Paid. Thank you. Your receipt is on its way by email.';

/** What a paid invoice says: the amount, the day and how, or less when Stripe has the payment ahead of the invoice. */
const paidWords = ({ payment }: InvoiceView): string =>
  payment
    ? `Paid in full: ${formatUsdExact(payment.amount)} on ${day(payment.paidAt)}, ${paidHow(payment.method)}. Thank you.`
    : PAID_AHEAD;

/**
 * How a sent, unpaid invoice is paid: what is owed and by when, then the pay
 * panel. Overdue changes the sentence and nothing else: the page still takes
 * payment and nothing is added to the total. Without Stripe or Turnstile the
 * page says who to call, and never fails.
 */
const Payment = ({ invoice, checkout }: Pick<InvoiceDetailProps, 'invoice' | 'checkout'>) => {
  const { number, amountOwed, overdue, dateDue, promo, from } = invoice;
  const owed = formatUsdExact(amountOwed);

  return (
    <section aria-label="Payment" className="border-line flex flex-col gap-5 border-t pt-8 print:hidden">
      <p className="font-display text-ink text-22 font-extrabold">
        {overdue ? `${owed} was due on ${day(dateDue)}.` : `${owed} is due by ${day(dateDue)}.`}
      </p>
      {checkout ? (
        <>
          <InvoicePayment number={number} amountOwed={amountOwed} takesPromoCode={!promo} {...checkout} />
          <noscript>
            <p className="text-muted">
              Turn on JavaScript to pay here, or call {from.ownerName} at {from.phone}.
            </p>
          </noscript>
        </>
      ) : (
        <p role="alert" className="rounded-md border border-red-700 p-4 font-semibold text-red-700">
          Online payment is unavailable right now. Call {from.ownerName} at {from.phone} to pay another way.
        </p>
      )}
    </section>
  );
};

/** What follows the line items: the pay panel for an unpaid invoice, a note for every other standing. */
const Standing = ({ invoice, standing, checkout }: InvoiceDetailProps) => {
  const { number, clientName, amountOwed, from } = invoice;

  switch (standing) {
    case 'unpaid':
      return <Payment invoice={invoice} checkout={checkout} />;
    case 'paid':
      return <Note>{paidWords(invoice)}</Note>;
    case 'processing':
      return <Note>{PROCESSING}</Note>;
    case 'cancelled':
      return (
        <Note>
          This invoice was cancelled. Nothing is owed on it, and nothing can be paid on it. Questions? Call{' '}
          {from.ownerName} at {from.phone}.
        </Note>
      );
    case 'draft':
      return (
        <Note>
          This is a preview. {number} has not been sent, and only you, signed in to the admin, can open this page.{' '}
          {clientName} will see it as it is drawn here, with a button to pay {formatUsdExact(amountOwed)}.
        </Note>
      );
  }
};

/**
 * The invoice page: the invoice as a client reads it, and below it whatever
 * its standing calls for. Drawn from a view, so nothing here can show the
 * time spent. The pay panel is left off the printed page; the document and
 * a paid or cancelled note stay.
 */
export const InvoiceDetail = ({ invoice, standing, checkout }: InvoiceDetailProps) => {
  const { number, from, clientName, lineItems, total, amountOwed, promo, dateSent, dateDue, estimateNumber } = invoice;

  return (
    <DocumentSheet
      kind="Invoice"
      number={number}
      standing={standingWords(invoice, standing)}
      from={from}
      clientLabel="Bill to"
      clientName={clientName}
      dates={[
        { label: 'Date sent', isoDate: dateSent },
        { label: 'Date due', isoDate: dateDue },
      ]}
      note={estimateNumber ? `From estimate ${estimateNumber}` : undefined}
    >
      <DocumentLines
        lineItems={lineItems}
        totalLabel="Total"
        total={total}
        discount={promo ? { promo, amountOwed } : undefined}
      />
      <Standing invoice={invoice} standing={standing} checkout={checkout} />
      <PrintButton />
    </DocumentSheet>
  );
};
