import 'server-only';

import type Stripe from 'stripe';

import { sessionKind, type SettledKind } from '@/lib/checkout-session';
import { type InvoiceView, invoiceView } from '@/lib/invoice-view';
import { invoiceAmountOwed, type InvoicePaymentState, totalOf } from '@/lib/invoicing';
import { storedPromo } from '@/lib/promo-code';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { InvoicesRepository } from '@/lib/repositories/InvoicesRepository';
import { getPayloadClient } from '@/lib/repositories/payload-client';
import { invoicePath } from '@/lib/routes';
import { absoluteUrl } from '@/lib/seo/metadata';
import { EmailService } from '@/lib/services/EmailService';
import { PromoCodeService } from '@/lib/services/PromoCodeService';
import { type SessionPromo, StripeService } from '@/lib/services/StripeService';
import { invoiceSessionMetadataSchema } from '@/lib/validation/invoicing';
import type { Invoice } from '@/payload-types';

const CENTS = 100;

/**
 * What the webhook's write came to. `not-payable` is money Stripe collected
 * for an invoice that was already paid another way or had been cancelled:
 * the invoice is left as it was and the owner is warned.
 */
export type InvoiceRecordOutcome = 'recorded' | 'already-recorded' | 'ignored' | 'unknown-invoice' | 'not-payable';

/** Whether an invoice's card form is shut (`closed`), or Stripe has the money or is settling it (`collected`). */
export type CheckoutClosure = 'closed' | 'collected';

/** What the client's Apply came to: the invoice as it now reads, a code that is not valid, or an invoice that takes none. */
export type PromoApplication = { kind: 'applied'; invoice: InvoiceView } | { kind: 'invalid' } | { kind: 'closed' };

/** One read of an invoice's payment: where it stands, and the session Stripe was asked about. */
interface PaymentReading {
  kind: SettledKind;
  session?: Stripe.Checkout.Session;
}

/**
 * Where a sent or paid invoice's payment stands. The invoice's own word is
 * taken first: paid is paid, whoever wrote it. Otherwise Stripe is asked
 * about the session the invoice remembers, since the webhook can be seconds
 * behind Checkout. Nothing is written.
 */
const readPayment = async (invoice: Invoice): Promise<PaymentReading> => {
  if (invoice.status === 'paid') {
    return { kind: 'paid' };
  }

  const remembered = invoice.payment?.checkoutSessionId;

  if (!remembered) {
    return { kind: 'unpaid' };
  }

  const session = await StripeService.retrieveCheckoutSession(remembered);

  return { kind: sessionKind(session), session };
};

/** For the invoice page: where the payment of an invoice it is about to draw stands. */
const standing = async (invoice: Invoice): Promise<SettledKind> => (await readPayment(invoice)).kind;

/** The coupon for the percent the invoice took; nothing for an invoice with no code. */
const sessionPromo = async (invoice: Invoice): Promise<SessionPromo | undefined> => {
  const promo = storedPromo(invoice);

  return promo ? { couponId: await StripeService.ensureCoupon(promo.percent), code: promo.code } : undefined;
};

/**
 * One line at the invoice's total, the percent taken through the coupon as
 * for an audit: Stripe rounds the discount exactly as `invoiceAmountOwed`
 * does, so the receipt and the invoice agree to the cent.
 */
const openSession = async (invoice: Invoice, token: string): Promise<Stripe.Checkout.Session> => {
  const { id, number, clientName, clientEmail, lineItems } = invoice;
  const session = await StripeService.createCheckoutSession({
    owner: { invoiceId: id },
    email: clientEmail,
    amount: totalOf(lineItems),
    returnUrl: absoluteUrl(invoicePath(token)),
    promo: await sessionPromo(invoice),
    line: { name: `Invoice ${number}`, description: `Billed to ${clientName}` },
    paymentDescription: `Invoice ${number} for ${clientName}`,
  });

  await InvoicesRepository.update(id, { payment: { checkoutSessionId: session.id } });

  return session;
};

const checkoutFor = (session: Stripe.Checkout.Session): InvoicePaymentState => {
  if (!session.client_secret) {
    throw new Error(`Checkout Session ${session.id} has no client secret`);
  }

  return { kind: 'checkout', clientSecret: session.client_secret };
};

/** Whether an open session charges what the invoice now shows as owed. */
const chargesWhatIsOwed = (session: Stripe.Checkout.Session, invoice: Invoice): boolean =>
  session.amount_total === Math.round(invoiceAmountOwed(invoice) * CENTS);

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

  const { kind, session } = await readPayment(invoice);

  if (kind !== 'unpaid') {
    return { kind };
  }

  if (session?.status === 'open') {
    if (chargesWhatIsOwed(session, invoice)) {
      return checkoutFor(session);
    }

    await StripeService.expireCheckoutSession(session.id);
  }

  return checkoutFor(await openSession(invoice, token));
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
const closeCheckout = async (invoice: Invoice): Promise<CheckoutClosure> => {
  const { kind, session } = await readPayment(invoice);

  if (kind !== 'unpaid') {
    return 'collected';
  }

  if (session?.status === 'open') {
    await StripeService.expireCheckoutSession(session.id);
  }

  return 'closed';
};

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
  const updated = await InvoicesRepository.update(invoice.id, { promo: { code, percent } });

  return { kind: 'applied', invoice: invoiceView(updated, new Date()) };
};

/** Logs through Payload's logger, the one sink here; if Payload itself is down, nothing can log. */
const logError = async (details: object, message: string): Promise<void> => {
  try {
    (await getPayloadClient()).logger.error(details, message);
  } catch {
    // Payload is unavailable; what the caller was doing goes on without the log line.
  }
};

const idOf = (value: string | { id: string } | null): string => (typeof value === 'string' ? value : (value?.id ?? ''));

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
    await logError(
      { invoiceId, errors: failures.map(({ reason }) => String(reason)) },
      'Invoice payment handled, but an email failed'
    );
  }
};

const publicEmail = async (): Promise<string> => (await GlobalsRepository.siteSettings()).email;

/**
 * Stripe collected an invoice that was no longer payable: the owner had
 * recorded a payment in the moment between, or cancelled it. The money is
 * real, so nothing is written over what the owner did; it is logged, and
 * the owner is told at the public email what to do about it.
 */
const warnNotPayable = async (
  invoice: Invoice,
  session: Stripe.Checkout.Session,
  collected: Collected
): Promise<void> => {
  await logError(
    { invoiceId: invoice.id, checkoutSessionId: session.id, status: invoice.status },
    'Stripe collected an invoice that was not payable'
  );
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
const paidBy = ({ status, payment }: Invoice, session: Stripe.Checkout.Session): boolean =>
  status === 'paid' && payment?.method === 'stripe' && payment.checkoutSessionId === session.id;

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
  const metadata = invoiceSessionMetadataSchema.safeParse(session.metadata);

  if (session.payment_status !== 'paid' || !metadata.success) {
    return 'ignored';
  }

  const invoice = await InvoicesRepository.findById(metadata.data.invoiceId);

  if (!invoice) {
    return 'unknown-invoice';
  }

  if (paidBy(invoice, session)) {
    return 'already-recorded';
  }

  const collected: Collected = { amount: (session.amount_total ?? 0) / CENTS, paidAt };

  if (invoice.status !== 'sent') {
    await warnNotPayable(invoice, session, collected);

    return 'not-payable';
  }

  const paid = await InvoicesRepository.update(invoice.id, {
    status: 'paid',
    payment: {
      method: 'stripe',
      ...collected,
      checkoutSessionId: session.id,
      paymentIntentId: idOf(session.payment_intent),
      customerId: idOf(session.customer),
    },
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
