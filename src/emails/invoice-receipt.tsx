/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Heading, Text } from '@react-email/components';

import { formatDate } from '@/lib/format-date';
import { formatUsdExact } from '@/lib/format-usd';
import type { InvoiceView } from '@/lib/invoice-view';
import { paidHow } from '@/lib/invoicing';

import { Action } from './document-parts';
import { EmailShell } from './email-shell';

interface InvoiceReceiptEmailProps {
  /** A paid invoice: its view carries the payment. */
  invoice: InvoiceView;
  /** The invoice page, which now says paid. */
  url: string;
}

/**
 * The Receipt: to the client, when their invoice becomes paid, whether
 * Stripe collected it or the owner recorded it. The invoice number, the
 * amount and the date.
 */
export const InvoiceReceiptEmail = ({ invoice: { number, clientName, payment }, url }: InvoiceReceiptEmailProps) => (
  <EmailShell preview={`Receipt for invoice ${number}: paid in full`}>
    <Heading as="h1">Receipt for invoice {number}</Heading>
    <Text>{clientName},</Text>
    {payment ? (
      <Text>
        We received {formatUsdExact(payment.amount)} for invoice {number} on {formatDate(payment.paidAt)}, paid{' '}
        {paidHow(payment.method)}. Thank you.
      </Text>
    ) : null}
    <Text>
      <strong>Invoice {number} is paid in full.</strong>
    </Text>
    <Action href={url}>View the paid invoice</Action>
  </EmailShell>
);
