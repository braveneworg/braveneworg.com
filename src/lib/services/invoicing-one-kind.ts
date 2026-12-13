/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { businessDay, isoOfDay } from '@/lib/business-day';
import { invoiceView } from '@/lib/invoice-view';
import { invoiceAmountOwed } from '@/lib/invoicing';
import { InvoicesRepository } from '@/lib/repositories/InvoicesRepository';
import { EmailService } from '@/lib/services/EmailService';
import { COLLECTED, delivered, done, type InvoicingResult, numberOf, refused } from '@/lib/services/invoicing-answers';
import { copyLines, INVOICES, invoiceUrl } from '@/lib/services/invoicing-kinds';
import type { InvoicingAction } from '@/lib/validation/invoicing';
import type { Estimate, Invoice } from '@/payload-types';

/**
 * The two of the owner's actions only one kind of document takes: a payment
 * is recorded on an invoice, and an invoice is made from an estimate.
 * `InvoicingService` has asked the lifecycle before it calls either.
 */

type RecordedPayment = Pick<Extract<InvoicingAction, { action: 'record-payment' }>, 'method' | 'day'>;

/**
 * Records a payment that arrived outside Stripe: the second of the two
 * writes that turn an invoice paid. The card form is shut first, so the
 * invoice page stops asking for payment, and an invoice Stripe has collected
 * or is settling is left for the webhook: recording over it would be the
 * client paying twice. The client is sent a receipt; the owner, who is doing
 * this, is sent nothing.
 */
export const recordPayment = async (
  invoice: Invoice,
  { method, day }: RecordedPayment,
  now: Date
): Promise<InvoicingResult> => {
  if (day > businessDay(now)) {
    return refused('The payment date cannot be in the future.');
  }

  if ((await INVOICES.closePayment(invoice)) === 'collected') {
    return refused(COLLECTED(numberOf(invoice)));
  }

  const paid = await InvoicesRepository.update(invoice.id, {
    status: 'paid',
    payment: { method, paidAt: isoOfDay(day), amount: invoiceAmountOwed(invoice) },
  });
  const { clientEmail } = paid;
  const number = numberOf(paid);
  const receipted = await delivered(
    number,
    EmailService.sendInvoiceReceipt(invoiceView(paid, now), { to: clientEmail, url: invoiceUrl(paid) })
  );

  return receipted
    ? done(`${number} is marked paid. A receipt went to ${clientEmail}.`)
    : refused(`${number} is marked paid, but the receipt to ${clientEmail} failed. Tell them yourself.`);
};

/**
 * A draft invoice made from a sent estimate: its lines (time spent
 * included), the client's name and email, a number of its own, and the
 * estimate it came from. The estimate stays as it was sent, so a deposit and
 * then the balance can each be made from it; the owner edits the draft's
 * lines to what that invoice bills.
 */
export const invoiceFromEstimate = async (estimate: Estimate): Promise<InvoicingResult> => {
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
