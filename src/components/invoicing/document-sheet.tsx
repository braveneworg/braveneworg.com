/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { type ReactNode, useId } from 'react';

import { Heading } from '@/components/ui/heading';
import { PhoneLink } from '@/components/ui/phone-link';
import { Text } from '@/components/ui/text';
import { formatDate } from '@/lib/format-date';
import { formatUsdExact } from '@/lib/format-usd';
import type { DocumentLine, Sender } from '@/lib/invoice-view';
import type { StoredPromo } from '@/lib/promo-code';
import { cn } from '@/lib/utils';

/** The small label over a block of the sheet: who it is from, who it is for, a date. */
const LABEL = 'text-muted text-sm font-semibold';
const LINK = 'text-accent focus-visible:outline-accent underline underline-offset-4 hover:no-underline';

interface DocumentDate {
  label: string;
  /** ISO 8601. A date the document does not have is left out. */
  isoDate?: string;
}

interface DocumentSheetProps {
  kind: 'Invoice' | 'Estimate';
  number: string;
  /** Where the document stands, in a few words: "Due November 29, 2026", "Paid", "Cancelled". */
  standing: string;
  from: Sender;
  /** What the client's side is headed: "Bill to" on an invoice, "Prepared for" on an estimate. */
  clientLabel: string;
  clientName: string;
  dates: DocumentDate[];
  /** A line under the heading, such as the estimate an invoice was made from. */
  note?: string;
  /** The line items, and whatever follows them. */
  children: ReactNode;
}

/**
 * The head of an invoice or an estimate as a client reads it, on the page
 * and on paper: what it is and where it stands over a rule in the ink, then
 * who it is from, who it is for and its dates. The body is the caller's. Not
 * on the Blueprint boards; set in their type and tokens.
 */
export const DocumentSheet = ({
  kind,
  number,
  standing,
  from,
  clientLabel,
  clientName,
  dates,
  note,
  children,
}: DocumentSheetProps) => {
  const fromId = useId();
  const clientId = useId();

  return (
    <article className="flex flex-col gap-8">
      <header className="border-ink flex flex-col gap-2 border-b-2 pb-5 md:flex-row md:items-end md:justify-between md:gap-6">
        <div className="flex flex-col gap-1">
          <Heading level={1} size="xl">
            {kind} {number}
          </Heading>
          {note ? (
            <Text size="small" tone="muted">
              {note}
            </Text>
          ) : null}
        </div>
        <p className="font-display text-ink text-19 font-bold md:text-right">{standing}</p>
      </header>
      <div className="grid gap-6 md:grid-cols-2 md:gap-10">
        {/* An `address` is the contact information of the document's author, and a group to a screen reader. */}
        <address aria-labelledby={fromId} className="flex flex-col gap-0.5 not-italic">
          <span id={fromId} className={LABEL}>
            From
          </span>
          <p className="font-semibold">{from.businessName}</p>
          <p>{from.ownerName}</p>
          <p>
            <PhoneLink phone={from.phone} className={LINK} />
          </p>
          <p>
            <a href={`mailto:${from.email}`} className={cn(LINK, 'break-all')}>
              {from.email}
            </a>
          </p>
        </address>
        <div className="flex flex-col gap-5">
          <section aria-labelledby={clientId} className="flex flex-col gap-0.5">
            <span id={clientId} className={LABEL}>
              {clientLabel}
            </span>
            <p className="font-semibold">{clientName}</p>
          </section>
          <dl className="flex flex-wrap gap-x-10 gap-y-3">
            {dates.map(({ label, isoDate }) =>
              isoDate ? (
                <div key={label} className="flex flex-col gap-0.5">
                  <dt className={LABEL}>{label}</dt>
                  <dd>
                    <time dateTime={isoDate}>{formatDate(isoDate)}</time>
                  </dd>
                </div>
              ) : null
            )}
          </dl>
        </div>
      </div>
      {children}
    </article>
  );
};

interface DocumentLinesProps {
  lineItems: DocumentLine[];
  /** "Total" on an invoice, "Estimated total" on an estimate. */
  totalLabel: string;
  total: number;
  /** The promo code an invoice took, with what is owed after it. */
  discount?: { promo: StoredPromo; amountOwed: number };
}

const COST = 'py-3 pl-4 text-right align-top tabular-nums';
/** The figure the client came for: the last row of the foot, in the display face. */
const SUM = 'font-display text-ink pt-4 text-22 font-extrabold md:text-26';
const SUBTOTAL = 'pt-4 font-semibold';

/**
 * The line items as a table: what was done and what it costs, every cost to
 * the cent so the column reads as one, and the total closing the list. Where
 * an invoice took a promo code, the discount and the amount owed follow it.
 */
export const DocumentLines = ({ lineItems, totalLabel, total, discount }: DocumentLinesProps) => (
  <table className="w-full border-collapse text-left">
    <caption className="sr-only">Line items</caption>
    <thead>
      <tr className="border-line border-b">
        <th scope="col" className={cn(LABEL, 'pb-2')}>
          What was done
        </th>
        <th scope="col" className={cn(LABEL, 'pb-2 pl-4 text-right')}>
          Cost
        </th>
      </tr>
    </thead>
    <tbody>
      {lineItems.map(({ key, description, amount }) => (
        <tr key={key} className="border-line border-b">
          <td className="py-3 align-top whitespace-pre-line">{description}</td>
          <td className={COST}>{formatUsdExact(amount)}</td>
        </tr>
      ))}
    </tbody>
    <tfoot>
      <tr>
        <th scope="row" className={cn('text-left', discount ? SUBTOTAL : SUM)}>
          {totalLabel}
        </th>
        <td className={cn('pl-4 text-right tabular-nums', discount ? SUBTOTAL : SUM)}>{formatUsdExact(total)}</td>
      </tr>
      {discount ? (
        <>
          <tr>
            <th scope="row" className="pt-1 text-left font-normal">
              Promo code {discount.promo.code}, {discount.promo.percent}% off
            </th>
            <td className="pt-1 pl-4 text-right tabular-nums">−{formatUsdExact(total - discount.amountOwed)}</td>
          </tr>
          <tr>
            <th scope="row" className={cn('text-left', SUM)}>
              Amount owed
            </th>
            <td className={cn('pl-4 text-right tabular-nums', SUM)}>{formatUsdExact(discount.amountOwed)}</td>
          </tr>
        </>
      ) : null}
    </tfoot>
  </table>
);
