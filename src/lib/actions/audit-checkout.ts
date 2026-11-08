'use server';

import { headers } from 'next/headers';

import { clientIp } from '@/lib/client-ip';
import { getPayloadClient } from '@/lib/repositories/payload-client';
import { AuditPaymentService, type CheckoutStart, type PaymentStatus } from '@/lib/services/AuditPaymentService';
import { RateLimiter } from '@/lib/services/RateLimiter';
import { payTokenSchema } from '@/lib/validation/audit-payment';

/** Every action here answers in this shape, so the checkout component has one thing to read. */
export interface ActionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

const INVALID_LINK = 'This payment link is not valid.';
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
 * Validates the token, then rate-limits by IP: a token is 256 random bits, but
 * nothing should let anyone try many of them quickly. `null` means go ahead.
 */
const refuse = async (payToken: unknown): Promise<{ token: string } | { error: string }> => {
  const parsed = payTokenSchema.safeParse(payToken);

  if (!parsed.success) {
    return { error: INVALID_LINK };
  }

  if (!RateLimiter.check(clientIp(await headers())).allowed) {
    return { error: RATE_LIMITED };
  }

  return { token: parsed.data };
};

/** For the modal and the pay page: a Checkout Session to render, or the request's state instead. */
export const startAuditCheckout = async (payToken: unknown): Promise<ActionResult<CheckoutStart>> => {
  try {
    const gate = await refuse(payToken);

    if ('error' in gate) {
      return { success: false, error: gate.error };
    }

    return { success: true, data: await AuditPaymentService.startCheckout(gate.token) };
  } catch (error) {
    await logError({ err: error }, 'Audit checkout failed');

    return { success: false, error: UNAVAILABLE };
  }
};

/**
 * For the modal once Checkout completes: reads the request and, if need be,
 * Stripe. A read only; the webhook alone records the payment.
 */
export const auditPaymentStatus = async (payToken: unknown): Promise<ActionResult<PaymentStatus>> => {
  try {
    const gate = await refuse(payToken);

    if ('error' in gate) {
      return { success: false, error: gate.error };
    }

    return { success: true, data: await AuditPaymentService.status(gate.token) };
  } catch (error) {
    await logError({ err: error }, 'Audit payment status failed');

    return { success: false, error: UNAVAILABLE };
  }
};
