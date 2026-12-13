/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import type Stripe from 'stripe';

import type { SettledKind } from '@/lib/checkout-session';
import { invoiceView } from '@/lib/invoice-view';
import { invoiceAmountOwed, type InvoicePaymentState, totalOf } from '@/lib/invoicing';
import { logger } from '@/lib/logger';
import { storedPromo } from '@/lib/promo-code';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { InvoicesRepository } from '@/lib/repositories/InvoicesRepository';
import { invoicePath } from '@/lib/routes';
import { absoluteUrl } from '@/lib/seo/metadata';
import { type CheckoutClosure, CheckoutService, type NewSession, type Payable } from '@/lib/services/CheckoutService';
import { EmailService } from '@/lib/services/EmailService';
import { PromoCodeService } from '@/lib/services/PromoCodeService';
import type { Invoice } from '@/payload-types';

/**
 * What the webhook's write came to. `not-payable` is money Stripe collected
 * for an invoice that was already paid another way or had been cancelled:
 * the invoice is left as it was and the owner is warned.
 */
export type InvoiceRecordOutcome = 'recorded' | 'already-recorded' | 'ignored' | 'unknown-invoice' | 'not-payable';

/** What the client's Apply came to: the code was taken, the code is not valid, or the invoice takes none. */
export type PromoApplication = { kind: 'applied' } | { kind: 'invalid' } | { kind: 'closed' };

/**
 * As much of an invoice as its payment is read from. The invoice's own word
 * is taken first: paid is paid, whoever wrote it, the webhook or the owner.
 */
const payableOf = (invoice: Invoice): Payable => ({
  paid: invoice.status === 'paid',
  checkoutSessionId: invoice.payment?.checkoutSessionId,
});

/** For the invoice page: where the payment of an invoice it is about to draw stands. */
const standing = async (invoice: Invoice): Promise<SettledKind> =>
  (await CheckoutService.read(payableOf(invoice))).kind;

/**
 * What a new session for an invoice charges: one line at the invoice's
 * total, the percent it took riding as a coupon as for an audit. Stripe
 * rounds the discount exactly as `invoiceAmountOwed` does, so the receipt
 * and the invoice agree to the cent.
 */
const chargeFor = (invoice: Invoice, token: string): NewSession => {
  const { id, number, clientName, clientEmail, lineItems } = invoice;

  return {
    owner: { invoiceId: id },
    email: clientEmail,
    amount: totalOf(lineItems),
    returnUrl: absoluteUrl(invoicePath(token)),
    promo: storedPromo(invoice),
    line: { name: `Invoice ${number}`, description: `Billed to ${clientName}` },
    paymentDescription: `Invoice ${number} for ${clientName}`,
  };
};

/** The invoice a client may read through a token: a sent, paid or cancelled one. A draft has no public page. */
const findSent = async (token: string): Promise<Invoice | null> => {
  const invoice = await InvoicesRepository.findByToken(token);

  return invoice && invoice.status !== 'draft' ? invoice : null;
};

/**
 * The pay button calls this, once the visitor is verified, for a Checkout
 * Session to render. An invoice that is paid, or paid at Stripe ahead of the
 * webhook, gets `paid` and no session: the line a client is never charged
 * twice on. A cancelled one gets `cancelled`. The session the invoice
 * remembers is handed back while it is open and charges what is owed; one
 * that charges another amount is closed first, and an expired one replaced.
 */
const startCheckout = async (token: string): Promise<InvoicePaymentState> => {
  const invoice = await findSent(token);

  if (!invoice) {
    return { kind: 'unknown' };
  }

  if (invoice.status === 'cancelled') {
    return { kind: 'cancelled' };
  }

  const reading = await CheckoutService.read(payableOf(invoice));

  if (reading.kind !== 'unpaid') {
    return { kind: reading.kind };
  }

  return CheckoutService.sessionFor(reading, {
    owed: invoiceAmountOwed(invoice),
    charge: async () => chargeFor(invoice, token),
    remember: (checkoutSessionId) => InvoicesRepository.update(invoice.id, { payment: { checkoutSessionId } }),
  });
};

/**
 * For the page after Checkout completes: the invoice's payment state now. A
 * read only. It opens no session and writes nothing.
 */
const state = async (token: string): Promise<InvoicePaymentState> => {
  const invoice = await findSent(token);

  if (!invoice) {
    return { kind: 'unknown' };
  }

  return invoice.status === 'cancelled' ? { kind: 'cancelled' } : { kind: await standing(invoice) };
};

/**
 * Shuts an invoice's card form before something changes what it would
 * charge or whether it may charge at all: a cancellation, a payment the
 * owner records, a promo code. `collected` means Stripe has the money or is
 * settling it, and the caller must not go on. Stripe refuses to expire a
 * session that completed in the meantime, and that failure is the caller's
 * to meet: nothing has been changed yet.
 */
const closeCheckout = async (invoice: Invoice): Promise<CheckoutClosure> =>
  CheckoutService.close(await CheckoutService.read(payableOf(invoice)));

/**
 * The client's Apply on the invoice page, and a Redemption: the code and
 * the percent it is worth now are fixed on the invoice, paid or not. Only a
 * sent, unpaid invoice that holds no code takes one. An invoice takes one
 * code at most and never swaps it, so where the owner placed one this
 * answers `closed` whatever is typed. The open card form is shut first: it
 * would charge the total.
 */
const applyPromo = async (token: string, input: string): Promise<PromoApplication> => {
  const invoice = await InvoicesRepository.findByToken(token);

  if (invoice?.status !== 'sent' || storedPromo(invoice)) {
    return { kind: 'closed' };
  }

  const quote = await PromoCodeService.quote(input, totalOf(invoice.lineItems));

  if (!quote) {
    return { kind: 'invalid' };
  }

  if ((await closeCheckout(invoice)) === 'collected') {
    return { kind: 'closed' };
  }

  const { code, percent } = quote;

  await InvoicesRepository.update(invoice.id, { promo: { code, percent } });

  return { kind: 'applied' };
};

interface Collected {
  /** US dollars, as Stripe totalled it. */
  amount: number;
  /** ISO 8601, from the webhook event. */
  paidAt: string;
}

/** The emails that follow a payment. They never undo the write; a failed send is logged. */
const sendAll = async (invoiceId: string, sends: Promise<void>[]): Promise<void> => {
  const failures = (await Promise.allSettled(sends)).filter((send) => send.status === 'rejected');

  if (failures.length > 0) {
    logger.error('Invoice payment handled, but an email failed', {
      invoiceId,
      errors: failures.map(({ reason }) => String(reason)),
    });
  }
};

const publicEmail = async (): Promise<string> => (await GlobalsRepository.siteSettings()).email;

/**
 * Stripe collected an invoice that was no longer payable: the owner had
 * recorded a payment in the moment between, or cancelled it. The money is
 * real, so nothing is written over what the owner did; it is logged, and
 * the owner is told at the public email what to do about it.
 */
const warnNotPayable = async (invoice: Invoice, checkoutSessionId: string, collected: Collected): Promise<void> => {
  logger.error('Stripe collected an invoice that was not payable', {
    invoiceId: invoice.id,
    checkoutSessionId,
    status: invoice.status,
  });
  await sendAll(invoice.id, [
    publicEmail().then((to) =>
      EmailService.sendInvoicePaidNotice(invoiceView(invoice, collected.paidAt), {
        to,
        replyTo: invoice.clientEmail,
        ...collected,
        conflict: invoice.status === 'paid' ? 'paid' : 'cancelled',
      })
    ),
  ]);
};

/** Whether this very session is what paid the invoice: Stripe sending its event again. */
const paidBy = ({ status, payment }: Invoice, checkoutSessionId: string): boolean =>
  status === 'paid' && payment?.method === 'stripe' && payment.checkoutSessionId === checkoutSessionId;

/**
 * The webhook's write: one of the two that turn an invoice paid, the other
 * being the payment the owner records. Idempotent on the session, since
 * Stripe retries. An invoice that is no longer `sent` is never written over.
 * The client's receipt and the owner's notice follow the write.
 */
const recordCompletedSession = async (
  session: Stripe.Checkout.Session,
  paidAt: string
): Promise<InvoiceRecordOutcome> => {
  const completed = CheckoutService.completed(session, paidAt);

  if (!completed || !('invoiceId' in completed.owner)) {
    return 'ignored';
  }

  const { owner, payment } = completed;
  const invoice = await InvoicesRepository.findById(owner.invoiceId);

  if (!invoice) {
    return 'unknown-invoice';
  }

  if (paidBy(invoice, payment.checkoutSessionId)) {
    return 'already-recorded';
  }

  const collected: Collected = { amount: payment.amount, paidAt };

  if (invoice.status !== 'sent') {
    await warnNotPayable(invoice, payment.checkoutSessionId, collected);

    return 'not-payable';
  }

  const paid = await InvoicesRepository.update(invoice.id, {
    status: 'paid',
    payment: { method: 'stripe', ...payment },
  });
  const view = invoiceView(paid, paidAt);

  await sendAll(paid.id, [
    EmailService.sendInvoiceReceipt(view, {
      to: paid.clientEmail,
      url: absoluteUrl(invoicePath(paid.token ?? '')),
    }),
    publicEmail().then((to) =>
      EmailService.sendInvoicePaidNotice(view, { to, replyTo: paid.clientEmail, ...collected })
    ),
  ]);

  return 'recorded';
};

export const InvoicePaymentService = {
  standing,
  startCheckout,
  state,
  closeCheckout,
  applyPromo,
  recordCompletedSession,
};
