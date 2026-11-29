/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Heading, Text } from '@react-email/components';

import { formatDate } from '@/lib/format-date';
import { formatUsdExact } from '@/lib/format-usd';
import type { EstimateView } from '@/lib/invoice-view';

import { Action, Dates, Lines, Parties } from './document-parts';
import { EmailShell } from './email-shell';

interface EstimateEmailProps {
  estimate: EstimateView;
  /** The estimate's own page, by its token. */
  url: string;
}

/**
 * To the client, when the owner sends an estimate or sends it again: what
 * the job is expected to cost, marked as an estimate throughout. Nothing is
 * owed on it, and the client says yes to the owner, not to the site.
 */
export const EstimateEmail = ({ estimate, url }: EstimateEmailProps) => {
  const { number, from, clientName, lineItems, total, dateSent } = estimate;

  return (
    <EmailShell preview={`Estimate ${number} from ${from.businessName}: ${formatUsdExact(total)}`}>
      <Heading as="h1">Estimate {number}</Heading>
      <Parties from={from} clientName={clientName} clientLabel="Prepared for" />
      <Dates dates={[{ label: 'Date sent', day: dateSent ? formatDate(dateSent) : '' }]} />
      <Lines lineItems={lineItems} totalLabel="Estimated total" total={total} />
      <Text>This is an estimate, not a bill: nothing is owed on it.</Text>
      <Action href={url}>View this estimate</Action>
      <Text>
        To go ahead, reply to this email or call {from.ownerName} at {from.phone}.
      </Text>
    </EmailShell>
  );
};
