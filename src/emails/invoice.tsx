/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Heading, Text } from '@react-email/components';

import { formatDate } from '@/lib/format-date';
import { formatUsdExact } from '@/lib/format-usd';
import type { InvoiceView } from '@/lib/invoice-view';

import { Action, Dates, Lines, Parties } from './document-parts';
import { EmailShell } from './email-shell';

interface InvoiceEmailProps {
  invoice: InvoiceView;
  /** The invoice page, by its token: where the client reads the invoice and pays it. */
  url: string;
}

const day = (isoDate: string | undefined): string => (isoDate ? formatDate(isoDate) : '');

/**
 * To the client, when the owner sends an invoice or sends it again: the
 * whole invoice, and the link to the page it is paid on. Drawn from the
 * view, so it holds what the page holds and never the time spent.
 */
export const InvoiceEmail = ({ invoice, url }: InvoiceEmailProps) => {
  const { number, from, clientName, lineItems, total, amountOwed, promo, dateSent, dateDue, estimateNumber } = invoice;

  return (
    <EmailShell
      preview={`Invoice ${number} from ${from.businessName}: ${formatUsdExact(amountOwed)} due ${day(dateDue)}`}
    >
      <Heading as="h1">Invoice {number}</Heading>
      {estimateNumber ? <Text>From estimate {estimateNumber}</Text> : null}
      <Parties from={from} clientName={clientName} clientLabel="Bill to" />
      <Dates
        dates={[
          { label: 'Date sent', day: day(dateSent) },
          { label: 'Date due', day: day(dateDue) },
        ]}
      />
      <Lines
        lineItems={lineItems}
        totalLabel="Total"
        total={total}
        discount={promo ? { promo, amountOwed } : undefined}
      />
      <Text>
        <strong>
          {formatUsdExact(amountOwed)} is due by {day(dateDue)}.
        </strong>
      </Text>
      <Action href={url}>View and pay this invoice</Action>
      <Text>
        Questions? Reply to this email or call {from.ownerName} at {from.phone}.
      </Text>
    </EmailShell>
  );
};
