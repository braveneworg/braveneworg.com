/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { formatDate } from '@/lib/format-date';
import type { EstimateView } from '@/lib/invoice-view';

import { DocumentLines, DocumentSheet } from './document-sheet';
import { PrintButton } from './print-button';

interface EstimateDetailProps {
  estimate: EstimateView;
}

/** Where the estimate stands, in the few words beside its heading. */
const standingWords = ({ status, dateSent }: EstimateView): string => {
  switch (status) {
    case 'draft':
      return 'Draft preview';
    case 'cancelled':
      return 'Cancelled';
    case 'sent':
      return dateSent ? `Sent ${formatDate(dateSent)}` : 'Sent';
  }
};

const noteFor = ({ status, number, clientName, from }: EstimateView): string => {
  switch (status) {
    case 'draft':
      return `This is a preview. ${number} has not been sent, and only you, signed in to the admin, can open this page. ${clientName} will see it as it is drawn here.`;
    case 'cancelled':
      return `This estimate was cancelled. Questions? Call ${from.ownerName} at ${from.phone}.`;
    case 'sent':
      return `This is an estimate, not a bill: nothing is owed on it. To go ahead, call ${from.ownerName} at ${from.phone} or write to ${from.email}.`;
  }
};

/**
 * The estimate's own page: what a job is expected to cost, marked as an
 * estimate throughout. Never payable, so there is no date due and nothing to
 * pay with: the client says yes to the owner, not to the site.
 */
export const EstimateDetail = ({ estimate }: EstimateDetailProps) => {
  const { number, from, clientName, lineItems, total, dateSent } = estimate;

  return (
    <DocumentSheet
      kind="Estimate"
      number={number}
      standing={standingWords(estimate)}
      from={from}
      clientLabel="Prepared for"
      clientName={clientName}
      dates={[{ label: 'Date sent', isoDate: dateSent }]}
    >
      <DocumentLines lineItems={lineItems} totalLabel="Estimated total" total={total} />
      <output className="bg-tint text-ink block rounded-lg p-5 font-semibold print:border print:bg-white">
        {noteFor(estimate)}
      </output>
      <PrintButton />
    </DocumentSheet>
  );
};
