/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import type { LifecycleKind } from '@/lib/document-lifecycle';
import { estimateSending, estimateView, invoiceSending, invoiceView, type Sender } from '@/lib/invoice-view';
import { totalOf } from '@/lib/invoicing';
import type { StoredPromo } from '@/lib/promo-code';
import { EstimatesRepository } from '@/lib/repositories/EstimatesRepository';
import { InvoicesRepository } from '@/lib/repositories/InvoicesRepository';
import { estimatePath, invoicePath } from '@/lib/routes';
import { absoluteUrl } from '@/lib/seo/metadata';
import { EmailService } from '@/lib/services/EmailService';
import { InvoicePaymentService } from '@/lib/services/InvoicePaymentService';
import { PromoCodeService } from '@/lib/services/PromoCodeService';
import type { Estimate, Invoice } from '@/payload-types';

/**
 * What differs between an invoice and an estimate when the owner acts on
 * one, and nothing else: where it is stored, what sending stamps on it, what
 * must be shut before it is cancelled, what a copy of it carries and the
 * email it goes out in. `InvoicingService` states each of the owner's
 * actions once and asks a kind for these.
 */

export type BillingDocument = Invoice | Estimate;

/** The moment of sending and who the document is from, as Site settings read then. */
export interface SendingStamp {
  /** ISO 8601. */
  now: string;
  sender: Sender;
}

/** The two things the owner's actions write on a sent document of either kind. */
interface SentChange {
  status?: 'cancelled';
  clientEmail?: string;
}

/** A draft marked sent, or why it could not be, in words for the owner. */
type SendOutcome<Document> = { sent: Document } | { refused: string };

export interface DocumentKind<Document extends BillingDocument> {
  name: LifecycleKind;
  collection: 'invoices' | 'estimates';
  find: (id: string) => Promise<Document | null>;
  change: (id: string, change: SentChange) => Promise<Document>;
  /** Writes the stamp that makes a draft sent. Written before any email, so the page exists first. */
  markSent: (draft: Document, stamp: SendingStamp) => Promise<SendOutcome<Document>>;
  /** Shuts whatever could still take money. `collected` means it already has, and the caller must not go on. */
  closePayment: (document: Document) => Promise<'closed' | 'collected'>;
  /** What the owner is told once a document of this kind is cancelled. */
  cancelledWords: (number: string) => string;
  /** A new draft with what a document of this kind carries over. Nothing sending or paying stamped. */
  copy: (document: Document) => Promise<Document>;
  /** Emails the document to its client, with the link to its page. */
  email: (document: Document, now: string) => Promise<void>;
}

type Line = Invoice['lineItems'][number];

/** A document's lines for a new one: what was done, the cost and the time spent, without the old rows' ids. */
export const copyLines = (lineItems: Line[]): Omit<Line, 'id'>[] =>
  lineItems.map(({ description, amount, timeSpent }) => ({ description, amount, timeSpent }));

export const invoiceUrl = ({ token }: Invoice): string => absoluteUrl(invoicePath(token ?? ''));

/**
 * The code the owner placed on a draft, at the percent it is worth now:
 * `undefined` for a draft with none, `null` for one the promo codes refuse.
 */
const placedPromo = async ({ promoCode, lineItems }: Invoice): Promise<StoredPromo | null | undefined> => {
  if (!promoCode) {
    return undefined;
  }

  const quote = await PromoCodeService.quote(promoCode, totalOf(lineItems));

  return quote ? { code: quote.code, percent: quote.percent } : null;
};

const estimateIdOf = ({ estimate }: Invoice): string | undefined =>
  typeof estimate === 'object' ? estimate?.id : (estimate ?? undefined);

/**
 * An invoice. Sending stamps the date due and the Redemption of a code the
 * owner placed, and a placed code the promo codes refuse stops the send:
 * never a silent full price. Its card form is shut before it is cancelled.
 * A copy carries the placed code and the estimate it came from; a code the
 * client had entered is theirs to enter again.
 */
export const INVOICES: DocumentKind<Invoice> = {
  name: 'invoice',
  collection: 'invoices',
  find: (id) => InvoicesRepository.findById(id),
  change: (id, change) => InvoicesRepository.update(id, change),
  markSent: async (draft, { now, sender }) => {
    const promo = await placedPromo(draft);

    if (promo === null) {
      return {
        refused: `Promo code ${draft.promoCode} is not on the Promo codes list, or is switched off. Remove it or switch it on, then send.`,
      };
    }

    return {
      sent: await InvoicesRepository.update(draft.id, {
        status: 'sent',
        ...invoiceSending(draft, { now, sender, promo }),
      }),
    };
  },
  closePayment: (invoice) => InvoicePaymentService.closeCheckout(invoice),
  cancelledWords: (number) => `${number} is cancelled. Its page says so, and nothing can be paid on it.`,
  copy: (invoice) => {
    const { clientName, clientEmail, lineItems, promoCode } = invoice;
    const estimate = estimateIdOf(invoice);

    return InvoicesRepository.create({
      status: 'draft',
      clientName,
      clientEmail,
      lineItems: copyLines(lineItems),
      ...(promoCode ? { promoCode } : {}),
      ...(estimate ? { estimate } : {}),
    });
  },
  email: (invoice, now) =>
    EmailService.sendInvoice(invoiceView(invoice, now), { to: invoice.clientEmail, url: invoiceUrl(invoice) }),
};

/** An estimate. Never payable: it has no date due, takes no promo code and has nothing to shut. */
export const ESTIMATES: DocumentKind<Estimate> = {
  name: 'estimate',
  collection: 'estimates',
  find: (id) => EstimatesRepository.findById(id),
  change: (id, change) => EstimatesRepository.update(id, change),
  markSent: async (draft, { now, sender }) => ({
    sent: await EstimatesRepository.update(draft.id, { status: 'sent', ...estimateSending({ now, sender }) }),
  }),
  closePayment: async () => 'closed',
  cancelledWords: (number) => `${number} is cancelled. Its page says so.`,
  copy: ({ clientName, clientEmail, lineItems }) =>
    EstimatesRepository.create({ status: 'draft', clientName, clientEmail, lineItems: copyLines(lineItems) }),
  email: (estimate) =>
    EmailService.sendEstimate(estimateView(estimate), {
      to: estimate.clientEmail,
      url: absoluteUrl(estimatePath(estimate.token ?? '')),
    }),
};
