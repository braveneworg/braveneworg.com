/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { amountOwed, type AuditBill, isPaid, type PaymentState } from '@/lib/audit-payment';
import type { ConfirmedPayment } from '@/lib/checkout-session';
import { logger } from '@/lib/logger';
import { storedPromo } from '@/lib/promo-code';
import { AuditRequestsRepository } from '@/lib/repositories/AuditRequestsRepository';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { auditPayPath } from '@/lib/routes';
import { absoluteUrl } from '@/lib/seo/metadata';
import { AuditCapacityService } from '@/lib/services/AuditCapacityService';
import { CheckoutService, type NewSession, type Payable } from '@/lib/services/CheckoutService';
import { EmailService } from '@/lib/services/EmailService';
import type { AuditRequest } from '@/payload-types';

export type RecordOutcome = 'recorded' | 'already-recorded' | 'unknown-request';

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

/** As much of a request as its payment is read from: the webhook's word, and the session it remembers. */
const payableOf = (request: AuditRequest): Payable => ({
  paid: isPaid(request),
  checkoutSessionId: request.payment?.checkoutSessionId,
});

/**
 * What a new session for a request charges: the audit's price now, less the
 * percent fixed on the request at submission, which rides as a coupon.
 */
const chargeFor = async (request: AuditRequest, payToken: string): Promise<NewSession> => ({
  owner: { auditRequestId: request.id },
  email: request.email,
  amount: await price(),
  returnUrl: absoluteUrl(auditPayPath(payToken)),
  promo: storedPromo(request),
  line: { name: 'Website Audit', description: `A recorded video review of ${request.websiteUrl}` },
  paymentDescription: `Website audit for ${request.businessName}`,
});

/**
 * The modal and the pay page call this to get a Checkout Session to render. A
 * request already paid, or paid at Stripe ahead of the webhook, gets `paid`
 * and no session; an open session is reused, an expired one replaced. So is
 * an open one that charges anything but what is owed now: the charge follows
 * the audit's price at payment (ADR 0002), so a card form opened before the
 * owner changed the price is shut and never charges the old one.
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
  const request = await AuditRequestsRepository.findByPayToken(payToken);

  if (!request) {
    return { kind: 'unknown' };
  }

  const reading = await CheckoutService.read(payableOf(request));

  if (reading.kind !== 'unpaid') {
    return { kind: reading.kind };
  }

  const full = await AuditCapacityService.fullNow();

  if (full) {
    return { kind: 'full', notice: full };
  }

  return CheckoutService.sessionFor(reading, {
    owed: amountOwed(await price(), storedPromo(request)),
    charge: () => chargeFor(request, payToken),
    remember: (checkoutSessionId) => AuditRequestsRepository.saveCheckoutSession(request.id, checkoutSessionId),
  });
};

/**
 * For the modal after Checkout completes: the request's payment state now.
 * A read only. It opens no session and never answers `full`: whether a fee
 * may be taken is the pay step's question, not this one's.
 */
const state = async (payToken: string): Promise<PaymentState> => {
  const request = await AuditRequestsRepository.findByPayToken(payToken);

  return { kind: request ? (await CheckoutService.read(payableOf(request))).kind : 'unknown' };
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
    logger.error('The audit price cannot be charged; the pay page states no amount', { err: error });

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

/**
 * The webhook's write, and the only path that turns an Audit Request into a
 * Paid Audit: what a completed session collected, as `CheckoutService` read
 * it. Idempotent on the request: Stripe retries, and a request that
 * is already paid is left alone. The emails follow the write and never undo
 * it; a failed send is logged.
 */
const recordPayment = async (auditRequestId: string, payment: ConfirmedPayment): Promise<RecordOutcome> => {
  const request = await AuditRequestsRepository.findById(auditRequestId);

  if (!request) {
    return 'unknown-request';
  }

  if (isPaid(request)) {
    return 'already-recorded';
  }

  const paid = await AuditRequestsRepository.recordPayment(request.id, payment);
  const options = { amount: payment.amount, paidAt: payment.paidAt };
  const sends = await Promise.allSettled([
    EmailService.sendRequesterPaidConfirmation(paid, options),
    EmailService.sendOwnerPaidNotification(paid, options),
  ]);
  const failures = sends.filter((send) => send.status === 'rejected');

  if (failures.length > 0) {
    logger.error('Audit payment recorded, but an email failed', {
      auditRequestId: paid.id,
      errors: failures.map(({ reason }) => String(reason)),
    });
  }

  return 'recorded';
};

export const AuditPaymentService = { price, startCheckout, state, bill, recordPayment };
