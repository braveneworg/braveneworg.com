import 'server-only';

import type Stripe from 'stripe';

import { amountOwed, type AuditBill, isPaid, type PaymentState } from '@/lib/audit-payment';
import { storedPromo } from '@/lib/promo-code';
import { AuditRequestsRepository, type ConfirmedPayment } from '@/lib/repositories/AuditRequestsRepository';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { getPayloadClient } from '@/lib/repositories/payload-client';
import { auditPayPath } from '@/lib/routes';
import { absoluteUrl } from '@/lib/seo/metadata';
import { AuditCapacityService } from '@/lib/services/AuditCapacityService';
import { EmailService } from '@/lib/services/EmailService';
import { type SessionPromo, StripeService } from '@/lib/services/StripeService';
import { checkoutSessionMetadataSchema } from '@/lib/validation/audit-payment';
import type { AuditRequest } from '@/payload-types';

const CENTS = 100;

export type RecordOutcome = 'recorded' | 'already-recorded' | 'ignored' | 'unknown-request';

/**
 * The audit's price is the `auditPrice` setting in the Pricing global, the
 * same number every page writes where its copy names the audit's price, so
 * the charge can never disagree with the site. Anything but a positive whole
 * number of dollars refuses.
 */
const price = async (): Promise<number> => {
  const { auditPrice } = await GlobalsRepository.pricing();

  if (!Number.isInteger(auditPrice) || auditPrice <= 0) {
    throw new Error('The audit price in Pricing is not a whole number of dollars');
  }

  return auditPrice;
};

/** Where a request's fee stands before anything is opened or refused. */
type SettledKind = 'paid' | 'processing' | 'unpaid';

/** Stripe's view of a remembered session, read only; the webhook is the one writer. */
const sessionKind = (session: Stripe.Checkout.Session): SettledKind => {
  if (session.payment_status === 'paid') {
    return 'paid';
  }

  return session.status === 'complete' ? 'processing' : 'unpaid';
};

/** One read of a request's payment: the request, where its fee stands, and the session Stripe was asked about. */
interface PaymentReading {
  request: AuditRequest;
  kind: SettledKind;
  session?: Stripe.Checkout.Session;
}

/**
 * The opening every question about a payment shares: find the request by its
 * pay token, take the webhook's word if it has paid, and otherwise ask
 * Stripe about the session the request remembers. Nothing is written.
 */
const readPayment = async (payToken: string): Promise<PaymentReading | null> => {
  const request = await AuditRequestsRepository.findByPayToken(payToken);

  if (!request) {
    return null;
  }

  if (isPaid(request)) {
    return { request, kind: 'paid' };
  }

  const remembered = request.payment?.checkoutSessionId;

  if (!remembered) {
    return { request, kind: 'unpaid' };
  }

  const session = await StripeService.retrieveCheckoutSession(remembered);

  return { request, kind: sessionKind(session), session };
};

/** The coupon for the percent fixed on the request at submission; nothing for a request stored without a code. */
const sessionPromo = async (request: AuditRequest): Promise<SessionPromo | undefined> => {
  const promo = storedPromo(request);

  return promo ? { couponId: await StripeService.ensureCoupon(promo.percent), code: promo.code } : undefined;
};

const openSession = async (request: AuditRequest, payToken: string): Promise<Stripe.Checkout.Session> => {
  const session = await StripeService.createCheckoutSession({
    owner: { auditRequestId: request.id },
    email: request.email,
    amount: await price(),
    returnUrl: absoluteUrl(auditPayPath(payToken)),
    promo: await sessionPromo(request),
    line: { name: 'Website Audit', description: `A recorded video review of ${request.websiteUrl}` },
    paymentDescription: `Website audit for ${request.businessName}`,
  });

  await AuditRequestsRepository.saveCheckoutSession(request.id, session.id);

  return session;
};

const checkoutFor = (session: Stripe.Checkout.Session): PaymentState => {
  if (!session.client_secret) {
    throw new Error(`Checkout Session ${session.id} has no client secret`);
  }

  return { kind: 'checkout', clientSecret: session.client_secret };
};

/**
 * The modal and the pay page call this to get a Checkout Session to render. A
 * request already paid, or paid at Stripe ahead of the webhook, gets `paid`
 * and no session; an open session is reused, an expired one replaced.
 *
 * While audits are full an unpaid request gets `full` and no session, a
 * remembered open one included: no fee is taken for an audit there is no
 * slot for. That is asked only after the request's own payment has been
 * ruled out, because the pay page is Stripe's return URL and a requester
 * whose payment took the last slot must read "paid" there. A card form
 * already on a screen when the last slot goes is not recalled, so the limit
 * can be passed by one.
 */
const startCheckout = async (payToken: string): Promise<PaymentState> => {
  const reading = await readPayment(payToken);

  if (!reading) {
    return { kind: 'unknown' };
  }

  if (reading.kind !== 'unpaid') {
    return { kind: reading.kind };
  }

  const full = await AuditCapacityService.fullNow();

  if (full) {
    return { kind: 'full', notice: full };
  }

  const { request, session } = reading;

  return checkoutFor(session?.status === 'open' ? session : await openSession(request, payToken));
};

/**
 * For the modal after Checkout completes: the request's payment state now.
 * A read only. It opens no session and never answers `full`: whether a fee
 * may be taken is the pay step's question, not this one's.
 */
const state = async (payToken: string): Promise<PaymentState> => ({
  kind: (await readPayment(payToken))?.kind ?? 'unknown',
});

/** Logs through Payload's logger, the one sink here; if Payload itself is down, nothing can log. */
const logError = async (details: object, message: string): Promise<void> => {
  try {
    (await getPayloadClient()).logger.error(details, message);
  } catch {
    // Payload is unavailable; what the caller was doing goes on without the log line.
  }
};

/**
 * The audit's price, or nothing when it cannot be charged: a page says so
 * instead of failing. The page's words give no reason, so the reason is
 * logged: a price that is not a whole number of dollars, or a read that
 * failed.
 */
const chargeablePrice = async (): Promise<number | undefined> => {
  try {
    return await price();
  } catch (error) {
    await logError({ err: error }, 'The audit price cannot be charged; the pay page states no amount');

    return undefined;
  }
};

/**
 * What the pay page shows of the request behind a pay token: whose it is,
 * the promo code it was stored with, and the amount owed. `null` for a token
 * no request carries. Stripe is not asked: the page's Checkout asks for the
 * payment state itself.
 */
const bill = async (payToken: string): Promise<AuditBill | null> => {
  const request = await AuditRequestsRepository.findByPayToken(payToken);

  if (!request) {
    return null;
  }

  const { businessName, websiteUrl, email, phone } = request;
  const promo = storedPromo(request);
  const fullPrice = await chargeablePrice();

  return {
    businessName,
    websiteUrl,
    requester: { email, ...(phone ? { phone } : {}) },
    ...(promo ? { promo } : {}),
    ...(fullPrice === undefined ? {} : { amount: amountOwed(fullPrice, promo) }),
  };
};

const idOf = (value: string | { id: string } | null): string => (typeof value === 'string' ? value : (value?.id ?? ''));

/**
 * The webhook's write, and the only path that turns an Audit Request into a
 * Paid Audit. Idempotent on the request: Stripe retries, and a request that
 * is already paid is left alone. The emails follow the write and never undo
 * it; a failed send is logged.
 */
const recordCompletedSession = async (session: Stripe.Checkout.Session, paidAt: string): Promise<RecordOutcome> => {
  const metadata = checkoutSessionMetadataSchema.safeParse(session.metadata);

  if (session.payment_status !== 'paid' || !metadata.success) {
    return 'ignored';
  }

  const request = await AuditRequestsRepository.findById(metadata.data.auditRequestId);

  if (!request) {
    return 'unknown-request';
  }

  if (isPaid(request)) {
    return 'already-recorded';
  }

  const payment: ConfirmedPayment = {
    checkoutSessionId: session.id,
    paymentIntentId: idOf(session.payment_intent),
    customerId: idOf(session.customer),
    amount: (session.amount_total ?? 0) / CENTS,
    paidAt,
  };
  const paid = await AuditRequestsRepository.recordPayment(request.id, payment);
  const options = { amount: payment.amount, paidAt };
  const sends = await Promise.allSettled([
    EmailService.sendRequesterPaidConfirmation(paid, options),
    EmailService.sendOwnerPaidNotification(paid, options),
  ]);
  const failures = sends.filter((send) => send.status === 'rejected');

  if (failures.length > 0) {
    await logError(
      { auditRequestId: paid.id, errors: failures.map(({ reason }) => String(reason)) },
      'Audit payment recorded, but an email failed'
    );
  }

  return 'recorded';
};

export const AuditPaymentService = { price, startCheckout, state, bill, recordCompletedSession };
