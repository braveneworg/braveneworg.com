import 'server-only';

import { businessDay, isoOfDay } from '@/lib/business-day';
import {
  estimateSending,
  estimateView,
  invoiceSending,
  invoiceView,
  type Sender,
  senderFrom,
} from '@/lib/invoice-view';
import { invoiceAmountOwed, type RecordedMethod, totalOf } from '@/lib/invoicing';
import type { StoredPromo } from '@/lib/promo-code';
import { EstimatesRepository } from '@/lib/repositories/EstimatesRepository';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { InvoicesRepository } from '@/lib/repositories/InvoicesRepository';
import { getPayloadClient } from '@/lib/repositories/payload-client';
import { estimatePath, invoicePath } from '@/lib/routes';
import { absoluteUrl } from '@/lib/seo/metadata';
import { EmailService } from '@/lib/services/EmailService';
import { InvoicePaymentService } from '@/lib/services/InvoicePaymentService';
import { PromoCodeService } from '@/lib/services/PromoCodeService';
import type { Estimate, Invoice } from '@/payload-types';

/**
 * What the owner does to an invoice or an estimate from the admin: send it,
 * send it again, cancel it, duplicate it, record a payment, make an invoice
 * from an estimate. The collections' field access closes a sent document to
 * the admin and the API, so these are the only writes it ever gets, and the
 * rules of each are stated here and nowhere else. The words are the
 * glossary's (`CONTEXT.md`, "Invoicing").
 *
 * Every function answers the owner in words: what was done, or why nothing
 * was. The caller has already checked that an admin is asking.
 */

/** A new draft the owner will want to open next. */
interface OpenNext {
  collection: 'invoices' | 'estimates';
  id: string;
}

export type InvoicingResult = { ok: true; message: string; open?: OpenNext } | { ok: false; message: string };

const done = (message: string, open?: OpenNext): InvoicingResult => ({ ok: true, message, ...(open ? { open } : {}) });

const refused = (message: string): InvoicingResult => ({ ok: false, message });

const NO_NAME = 'Add your name in Site settings first: a document names you as the person to contact.';
const NOT_A_DRAFT = (number: string): string => `Only a draft is sent. ${number} is no longer one.`;
const NOTHING_OWED = (number: string): string => `Give the line items a cost first: ${number} comes to nothing.`;
const SENT_NOT_DELIVERED = (number: string, to: string): string =>
  `${number} is sent and its page is live, but the email to ${to} failed. Press Send again to deliver it.`;
const NOT_DELIVERED = (number: string, to: string): string =>
  `The email to ${to} failed. ${number} is unchanged: try again.`;
const COLLECTED = (number: string): string =>
  `Stripe has collected ${number}, or is settling it. Reload in a moment: it will show as paid.`;

/** Logs through Payload's logger, the one sink here; if Payload itself is down, nothing can log. */
const logError = async (details: object, message: string): Promise<void> => {
  try {
    (await getPayloadClient()).logger.error(details, message);
  } catch {
    // Payload is unavailable; the owner is still told what happened.
  }
};

/** A send that failed, as a word for the owner instead of a throw. */
const delivered = async (number: string, send: Promise<void>): Promise<boolean> => {
  try {
    await send;

    return true;
  } catch (error) {
    await logError({ err: error, number }, 'A document was sent, but its email failed');

    return false;
  }
};

/** Who a document sent now is from. */
const sender = async (): Promise<Sender> => senderFrom(await GlobalsRepository.siteSettings());

const now = (): string => new Date().toISOString();

const numberOf = ({ number }: { number?: string | null }): string => number ?? '';

const invoiceUrl = ({ token }: Invoice): string => absoluteUrl(invoicePath(token ?? ''));

const estimateUrl = ({ token }: Estimate): string => absoluteUrl(estimatePath(token ?? ''));

const emailInvoice = (invoice: Invoice): Promise<boolean> =>
  delivered(
    numberOf(invoice),
    EmailService.sendInvoice(invoiceView(invoice, now()), { to: invoice.clientEmail, url: invoiceUrl(invoice) })
  );

const emailEstimate = (estimate: Estimate): Promise<boolean> =>
  delivered(
    numberOf(estimate),
    EmailService.sendEstimate(estimateView(estimate), { to: estimate.clientEmail, url: estimateUrl(estimate) })
  );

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

/** Why a draft cannot be sent yet, or nothing when it can. The same for an invoice and an estimate. */
const notSendable = (document: Invoice | Estimate, from: Sender): string | undefined => {
  const number = numberOf(document);

  if (document.status !== 'draft') {
    return NOT_A_DRAFT(number);
  }

  if (totalOf(document.lineItems) <= 0) {
    return NOTHING_OWED(number);
  }

  return from.ownerName ? undefined : NO_NAME;
};

/**
 * Sends a draft invoice. The stamp is written first (status, the moment, the
 * sender, the date due, and the Redemption of a code the owner placed), so a
 * client is never emailed a link to a page that does not exist. If the email
 * then fails the invoice is sent all the same and the owner is told to send
 * it again. A placed code the promo codes refuse stops the send: never a
 * silent full price.
 */
const sendInvoice = async (id: string): Promise<InvoicingResult> => {
  const invoice = await InvoicesRepository.findById(id);

  if (!invoice) {
    return refused('That invoice no longer exists.');
  }

  const from = await sender();
  const blocked = notSendable(invoice, from);

  if (blocked) {
    return refused(blocked);
  }

  const promo = await placedPromo(invoice);

  if (promo === null) {
    return refused(
      `Promo code ${invoice.promoCode} is not on the Promo codes list, or is switched off. Remove it or switch it on, then send.`
    );
  }

  const sent = await InvoicesRepository.update(id, {
    status: 'sent',
    ...invoiceSending(invoice, { now: now(), sender: from, promo }),
  });
  const { clientEmail } = sent;

  return (await emailInvoice(sent))
    ? done(`${numberOf(sent)} was sent to ${clientEmail}.`)
    : refused(SENT_NOT_DELIVERED(numberOf(sent), clientEmail));
};

/**
 * Sends a sent invoice again, unchanged, to the same address or a corrected
 * one. The address is the one thing about a sent document the owner may
 * correct, and the date sent never moves.
 */
const sendInvoiceAgain = async (id: string, correctedEmail?: string): Promise<InvoicingResult> => {
  const invoice = await InvoicesRepository.findById(id);

  if (invoice?.status !== 'sent') {
    return refused('Only a sent, unpaid invoice is sent again.');
  }

  const current =
    correctedEmail && correctedEmail !== invoice.clientEmail
      ? await InvoicesRepository.update(id, { clientEmail: correctedEmail })
      : invoice;
  const { clientEmail } = current;

  return (await emailInvoice(current))
    ? done(`${numberOf(current)} was sent again to ${clientEmail}.`)
    : refused(NOT_DELIVERED(numberOf(current), clientEmail));
};

/**
 * Cancels a sent invoice: its page stays and says so, nothing can be paid on
 * it, and its number is never used again. The card form is shut first. A
 * paid invoice cannot be cancelled, and one Stripe is collecting is treated
 * as paid.
 */
const cancelInvoice = async (id: string): Promise<InvoicingResult> => {
  const invoice = await InvoicesRepository.findById(id);

  if (invoice?.status === 'paid') {
    return refused('A paid invoice cannot be cancelled.');
  }

  if (invoice?.status !== 'sent') {
    return refused('Only a sent invoice is cancelled. A draft is deleted.');
  }

  if ((await InvoicePaymentService.closeCheckout(invoice)) === 'collected') {
    return refused(COLLECTED(numberOf(invoice)));
  }

  await InvoicesRepository.update(id, { status: 'cancelled' });

  return done(`${numberOf(invoice)} is cancelled. Its page says so, and nothing can be paid on it.`);
};

type Line = Invoice['lineItems'][number];

/** A document's lines for a new one: what was done, the cost and the time spent, without the old rows' ids. */
const copyLines = (lineItems: Line[]): Omit<Line, 'id'>[] =>
  lineItems.map(({ description, amount, timeSpent }) => ({ description, amount, timeSpent }));

const estimateIdOf = ({ estimate }: Invoice): string | undefined =>
  typeof estimate === 'object' ? estimate?.id : (estimate ?? undefined);

/**
 * A cancelled invoice as a new draft: the same client and lines, the code
 * the owner had placed and the estimate it came from, under a new number.
 * How a sent invoice is corrected. Nothing sending or paying stamped is
 * carried over, and a code the client had entered is theirs to enter again.
 */
const duplicateInvoice = async (id: string): Promise<InvoicingResult> => {
  const invoice = await InvoicesRepository.findById(id);

  if (invoice?.status !== 'cancelled') {
    return refused('Only a cancelled invoice is duplicated.');
  }

  const { clientName, clientEmail, lineItems, promoCode } = invoice;
  const estimate = estimateIdOf(invoice);
  const draft = await InvoicesRepository.create({
    status: 'draft',
    clientName,
    clientEmail,
    lineItems: copyLines(lineItems),
    ...(promoCode ? { promoCode } : {}),
    ...(estimate ? { estimate } : {}),
  });

  return done(`${numberOf(draft)} is a new draft with the lines of ${numberOf(invoice)}.`, {
    collection: 'invoices',
    id: draft.id,
  });
};

export interface RecordedPayment {
  method: RecordedMethod;
  /** The day the money arrived, `YYYY-MM-DD`. */
  day: string;
}

/**
 * Records a payment that arrived outside Stripe: the second of the two
 * writes that turn an invoice paid. The card form is shut first, so the
 * invoice page stops asking for payment, and an invoice Stripe has collected
 * or is settling is left for the webhook: recording over it would be the
 * client paying twice. The client is sent a receipt; the owner, who is doing
 * this, is sent nothing.
 */
const recordPayment = async (id: string, { method, day }: RecordedPayment): Promise<InvoicingResult> => {
  const invoice = await InvoicesRepository.findById(id);

  if (invoice?.status !== 'sent') {
    return refused('A payment is recorded on a sent, unpaid invoice only.');
  }

  if (day > businessDay(new Date())) {
    return refused('The payment date cannot be in the future.');
  }

  if ((await InvoicePaymentService.closeCheckout(invoice)) === 'collected') {
    return refused(COLLECTED(numberOf(invoice)));
  }

  const paid = await InvoicesRepository.update(id, {
    status: 'paid',
    payment: { method, paidAt: isoOfDay(day), amount: invoiceAmountOwed(invoice) },
  });
  const { clientEmail } = paid;
  const receipted = await delivered(
    numberOf(paid),
    EmailService.sendInvoiceReceipt(invoiceView(paid, now()), { to: clientEmail, url: invoiceUrl(paid) })
  );

  return receipted
    ? done(`${numberOf(paid)} is marked paid. A receipt went to ${clientEmail}.`)
    : refused(`${numberOf(paid)} is marked paid, but the receipt to ${clientEmail} failed. Tell them yourself.`);
};

/** Sends a draft estimate, as an invoice is sent. An estimate has no date due and takes no promo code. */
const sendEstimate = async (id: string): Promise<InvoicingResult> => {
  const estimate = await EstimatesRepository.findById(id);

  if (!estimate) {
    return refused('That estimate no longer exists.');
  }

  const from = await sender();
  const blocked = notSendable(estimate, from);

  if (blocked) {
    return refused(blocked);
  }

  const sent = await EstimatesRepository.update(id, {
    status: 'sent',
    ...estimateSending({ now: now(), sender: from }),
  });
  const { clientEmail } = sent;

  return (await emailEstimate(sent))
    ? done(`${numberOf(sent)} was sent to ${clientEmail}.`)
    : refused(SENT_NOT_DELIVERED(numberOf(sent), clientEmail));
};

/** Sends a sent estimate again, unchanged, to the same address or a corrected one. */
const sendEstimateAgain = async (id: string, correctedEmail?: string): Promise<InvoicingResult> => {
  const estimate = await EstimatesRepository.findById(id);

  if (estimate?.status !== 'sent') {
    return refused('Only a sent estimate is sent again.');
  }

  const current =
    correctedEmail && correctedEmail !== estimate.clientEmail
      ? await EstimatesRepository.update(id, { clientEmail: correctedEmail })
      : estimate;
  const { clientEmail } = current;

  return (await emailEstimate(current))
    ? done(`${numberOf(current)} was sent again to ${clientEmail}.`)
    : refused(NOT_DELIVERED(numberOf(current), clientEmail));
};

/** Cancels a sent estimate: its page stays and says so. */
const cancelEstimate = async (id: string): Promise<InvoicingResult> => {
  const estimate = await EstimatesRepository.findById(id);

  if (estimate?.status !== 'sent') {
    return refused('Only a sent estimate is cancelled. A draft is deleted.');
  }

  await EstimatesRepository.update(id, { status: 'cancelled' });

  return done(`${numberOf(estimate)} is cancelled. Its page says so.`);
};

/** A cancelled estimate as a new draft: the same client and lines under a new number. */
const duplicateEstimate = async (id: string): Promise<InvoicingResult> => {
  const estimate = await EstimatesRepository.findById(id);

  if (estimate?.status !== 'cancelled') {
    return refused('Only a cancelled estimate is duplicated.');
  }

  const { clientName, clientEmail, lineItems } = estimate;
  const draft = await EstimatesRepository.create({
    status: 'draft',
    clientName,
    clientEmail,
    lineItems: copyLines(lineItems),
  });

  return done(`${numberOf(draft)} is a new draft with the lines of ${numberOf(estimate)}.`, {
    collection: 'estimates',
    id: draft.id,
  });
};

/**
 * A draft invoice made from a sent estimate: its lines (time spent
 * included), the client's name and email, a number of its own, and the
 * estimate it came from. The estimate stays as it was sent, so a deposit and
 * then the balance can each be made from it; the owner edits the draft's
 * lines to what that invoice bills.
 */
const invoiceFromEstimate = async (id: string): Promise<InvoicingResult> => {
  const estimate = await EstimatesRepository.findById(id);

  if (estimate?.status !== 'sent') {
    return refused('An invoice is made from a sent estimate only.');
  }

  const { clientName, clientEmail, lineItems } = estimate;
  const draft = await InvoicesRepository.create({
    status: 'draft',
    clientName,
    clientEmail,
    lineItems: copyLines(lineItems),
    estimate: estimate.id,
  });

  return done(`${numberOf(draft)} is a new draft made from ${numberOf(estimate)}. Edit its lines, then send it.`, {
    collection: 'invoices',
    id: draft.id,
  });
};

export const InvoicingService = {
  sendInvoice,
  sendInvoiceAgain,
  cancelInvoice,
  duplicateInvoice,
  recordPayment,
  sendEstimate,
  sendEstimateAgain,
  cancelEstimate,
  duplicateEstimate,
  invoiceFromEstimate,
};
