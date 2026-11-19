import 'server-only';

import type Stripe from 'stripe';

import type { FullNotice } from '@/lib/audit-capacity';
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

/** What the pay page or the modal gets when it asks to pay. `full`: no slot is free, so no fee is taken. */
export type CheckoutStart =
  | { kind: 'checkout'; clientSecret: string }
  | { kind: 'paid' }
  | { kind: 'processing' }
  | { kind: 'unknown' }
  | { kind: 'full'; notice: FullNotice };

/** `processing`: Checkout finished but the payment method has not settled (a bank debit). */
export type PaymentStatus = 'paid' | 'processing' | 'unpaid' | 'unknown';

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

const isPaid = ({ payment }: AuditRequest): boolean => Boolean(payment?.paidAt);

/** Stripe's view of a remembered session, read only; the webhook is the one writer. */
const sessionStatus = (session: Stripe.Checkout.Session): PaymentStatus => {
  if (session.payment_status === 'paid') {
    return 'paid';
  }

  return session.status === 'complete' ? 'processing' : 'unpaid';
};

/** The coupon for the percent fixed on the request at submission; nothing for a request stored without a code. */
const sessionPromo = async (request: AuditRequest): Promise<SessionPromo | undefined> => {
  const promo = storedPromo(request);

  return promo ? { couponId: await StripeService.ensureCoupon(promo.percent), code: promo.code } : undefined;
};

const openSession = async (request: AuditRequest, payToken: string): Promise<Stripe.Checkout.Session> => {
  const session = await StripeService.createCheckoutSession({
    auditRequestId: request.id,
    email: request.email,
    businessName: request.businessName,
    websiteUrl: request.websiteUrl,
    amount: await price(),
    returnUrl: absoluteUrl(auditPayPath(payToken)),
    promo: await sessionPromo(request),
  });

  await AuditRequestsRepository.saveCheckoutSession(request.id, session.id);

  return session;
};

const checkoutFor = (session: Stripe.Checkout.Session): CheckoutStart => {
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
const startCheckout = async (payToken: string): Promise<CheckoutStart> => {
  const request = await AuditRequestsRepository.findByPayToken(payToken);

  if (!request) {
    return { kind: 'unknown' };
  }

  if (isPaid(request)) {
    return { kind: 'paid' };
  }

  const remembered = request.payment?.checkoutSessionId;

  if (remembered) {
    const session = await StripeService.retrieveCheckoutSession(remembered);
    const status = sessionStatus(session);

    if (status !== 'unpaid') {
      return { kind: status };
    }

    const full = await AuditCapacityService.fullNow();

    if (full) {
      return { kind: 'full', notice: full };
    }

    if (session.status === 'open') {
      return checkoutFor(session);
    }

    return checkoutFor(await openSession(request, payToken));
  }

  const full = await AuditCapacityService.fullNow();

  return full ? { kind: 'full', notice: full } : checkoutFor(await openSession(request, payToken));
};

/** For the modal after Checkout completes: what the request's payment looks like now. */
const status = async (payToken: string): Promise<PaymentStatus> => {
  const request = await AuditRequestsRepository.findByPayToken(payToken);

  if (!request) {
    return 'unknown';
  }

  if (isPaid(request)) {
    return 'paid';
  }

  const remembered = request.payment?.checkoutSessionId;

  return remembered ? sessionStatus(await StripeService.retrieveCheckoutSession(remembered)) : 'unpaid';
};

const idOf = (value: string | { id: string } | null): string => (typeof value === 'string' ? value : (value?.id ?? ''));

const logError = async (details: object, message: string): Promise<void> => {
  try {
    (await getPayloadClient()).logger.error(details, message);
  } catch {
    // Payload is unavailable; the payment is already recorded.
  }
};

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

export const AuditPaymentService = { price, startCheckout, status, recordCompletedSession };
