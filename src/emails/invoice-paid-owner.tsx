/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Heading, Text } from '@react-email/components';

import { formatDate } from '@/lib/format-date';
import { formatUsdExact } from '@/lib/format-usd';
import type { InvoiceView } from '@/lib/invoice-view';

import { EmailShell } from './email-shell';

/** Why a payment Stripe collected was not written onto the invoice: it was no longer payable. */
export type PaymentConflict = 'paid' | 'cancelled';

interface InvoicePaidOwnerEmailProps {
  invoice: InvoiceView;
  /** What Stripe collected, in US dollars. */
  amount: number;
  /** When Stripe confirmed it, ISO 8601. */
  paidAt: string;
  /** Set when the invoice was already paid or cancelled, and so was left as it was. */
  conflict?: PaymentConflict;
}

const ALREADY_PAID =
  'but the invoice was already recorded as paid. It was left as it was. The client has paid twice: refund this payment in Stripe.';
const CANCELLED =
  'but the invoice had been cancelled. It was left as it was. Refund this payment in Stripe, or agree with the client what it pays for.';

/**
 * To the owner's public email, when Stripe collects an invoice. A payment
 * the owner recorded sends them nothing: they were there. When Stripe
 * collects an invoice that was no longer payable, the same email says so
 * instead, and what to do about the money.
 */
export const InvoicePaidOwnerEmail = ({ invoice, amount, paidAt, conflict }: InvoicePaidOwnerEmailProps) => {
  const { number, clientName, promo } = invoice;
  const paid = formatUsdExact(amount);
  const on = formatDate(paidAt);

  return conflict ? (
    <EmailShell preview={`Check invoice ${number}: Stripe collected a payment it should not have`}>
      <Heading as="h1">Check invoice {number}</Heading>
      <Text>
        Stripe collected {paid} from {clientName} for invoice {number} on {on},{' '}
        {conflict === 'paid' ? ALREADY_PAID : CANCELLED}
      </Text>
    </EmailShell>
  ) : (
    <EmailShell preview={`Paid: invoice ${number}, ${paid} from ${clientName}`}>
      <Heading as="h1">Paid: invoice {number}</Heading>
      <Text>
        {clientName} paid {paid} for invoice {number} through Stripe on {on}.
      </Text>
      {promo ? (
        <Text>
          Promo code {promo.code}, {promo.percent}% off
        </Text>
      ) : null}
      <Text>The invoice is marked paid, and the client has been emailed a receipt.</Text>
    </EmailShell>
  );
};
