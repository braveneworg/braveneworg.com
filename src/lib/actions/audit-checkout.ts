'use server';

import { headers } from 'next/headers';

import type { PaymentAnswer, PaymentState } from '@/lib/audit-payment';
import { clientIp } from '@/lib/client-ip';
import { getPayloadClient } from '@/lib/repositories/payload-client';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { RateLimiter } from '@/lib/services/RateLimiter';
import { payTokenSchema } from '@/lib/validation/audit-payment';

const RATE_LIMITED = 'Too many attempts from your connection. Please try again in a few minutes, or call us.';
const UNAVAILABLE = 'Payment is unavailable right now. Please try again, or call us.';

const logError = async (details: object, message: string): Promise<void> => {
  try {
    (await getPayloadClient()).logger.error(details, message);
  } catch {
    // Payload is unavailable; the visitor still gets the generic error.
  }
};

/**
 * The path both actions take to the payment service. The token's shape is
 * checked first: a string that is not a pay token belongs to no request, so
 * it gets the answer a token nobody holds gets, `unknown`, before the
 * database is asked. Then the visitor's rate limit: a token is 256 random
 * bits, but nothing should let anyone try many of them quickly. What the
 * service answers is passed on as it is; a refusal says nothing about the
 * payment.
 */
const answer = async (
  payToken: unknown,
  ask: (token: string) => Promise<PaymentState>,
  failure: string
): Promise<PaymentAnswer> => {
  try {
    const parsed = payTokenSchema.safeParse(payToken);

    if (!parsed.success) {
      return { kind: 'unknown' };
    }

    if (!RateLimiter.check(clientIp(await headers())).allowed) {
      return { kind: 'refused', message: RATE_LIMITED };
    }

    return await ask(parsed.data);
  } catch (error) {
    await logError({ err: error }, failure);

    return { kind: 'refused', message: UNAVAILABLE };
  }
};

/** For the modal and the pay page: a Checkout Session to render, or the request's payment state instead. */
export const startAuditCheckout = async (payToken: unknown): Promise<PaymentAnswer> =>
  answer(payToken, AuditPaymentService.startCheckout, 'Audit checkout failed');

/**
 * For the modal once Checkout completes: reads the request and, if need be,
 * Stripe. A read only; the webhook alone records the payment.
 */
export const auditPaymentState = async (payToken: unknown): Promise<PaymentAnswer> =>
  answer(payToken, AuditPaymentService.state, 'Audit payment state failed');
