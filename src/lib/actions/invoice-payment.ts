/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use server';

import { headers } from 'next/headers';

import { clientIp } from '@/lib/client-ip';
import type { InvoicePaymentAnswer } from '@/lib/invoicing';
import { type LeadGateOptions, receiveSubmission } from '@/lib/lead-gate';
import { logger } from '@/lib/logger';
import { InvoicePaymentService } from '@/lib/services/InvoicePaymentService';
import { PromoRateLimiter, RateLimiter } from '@/lib/services/RateLimiter';
import {
  documentTokenSchema,
  INVOICE_PAY_FIELDS,
  invoicePaySchema,
  type InvoicePayState,
  type InvoicePaySubmission,
} from '@/lib/validation/invoicing';
import { NOT_A_PROMO_CODE, promoCodeInputSchema } from '@/lib/validation/promo-code';

const RATE_LIMITED = 'Too many attempts from your connection. Please try again in a few minutes, or call us.';
const UNAVAILABLE = 'Payment is unavailable right now. Please try again, or call us.';
const INVALID_LINK = 'This invoice link is not valid.';

/**
 * A press of the pay button is refused without a Turnstile token: a card
 * form is opened for a person, and a browser with JavaScript off could not
 * show one anyway. The messages name the phone because the invoice above the
 * button gives it.
 */
const GATE: LeadGateOptions<never, InvoicePaySubmission> = {
  schema: invoicePaySchema,
  fields: INVOICE_PAY_FIELDS,
  unverified: 'refuse',
  messages: {
    tooMany: RATE_LIMITED,
    notAPerson: 'We could not confirm this came from a person. Please try again, or call us.',
  },
};

/**
 * The pay button's action. The lead gate parses, checks the honeypot, the
 * rate limit and Turnstile, so a Checkout Session is only ever opened for a
 * verified visitor. What is left is the payment service's answer: a session
 * to render, or that the invoice is paid, settling or cancelled. Nothing
 * here writes a payment: the webhook does.
 */
export const startInvoiceCheckout = async (
  _previous: InvoicePayState,
  formData: FormData
): Promise<InvoicePayState> => {
  try {
    const outcome = await receiveSubmission(formData, GATE);

    if (outcome.kind === 'answered') {
      return outcome.state;
    }

    const payment = await InvoicePaymentService.startCheckout(outcome.data.token);

    return payment.kind === 'unknown' ? { success: false, error: INVALID_LINK } : { success: true, payment };
  } catch (error) {
    logger.error('Invoice checkout failed', { err: error });

    return { success: false, error: UNAVAILABLE };
  }
};

/**
 * For the invoice page once Checkout completes: reads the invoice and, if
 * need be, Stripe. A read only. The token's shape is checked before the
 * database is asked, and the visitor's rate limit before either: a token is
 * 256 random bits, but nothing should let anyone try many of them quickly.
 */
export const invoicePaymentState = async (token: unknown): Promise<InvoicePaymentAnswer> => {
  try {
    const parsed = documentTokenSchema.safeParse(token);

    if (!parsed.success) {
      return { kind: 'unknown' };
    }

    if (!RateLimiter.check(clientIp(await headers())).allowed) {
      return { kind: 'refused', message: RATE_LIMITED };
    }

    return await InvoicePaymentService.state(parsed.data);
  } catch (error) {
    logger.error('Invoice payment state failed', { err: error });

    return { kind: 'refused', message: UNAVAILABLE };
  }
};

/** What the invoice page's Apply button gets back: the code was taken, or a message for beside the field. */
export type ApplyInvoicePromoResult = { success: true } | { success: false; error: string };

const TOO_MANY_TRIES = 'Too many tries from your connection. Please try again in a few minutes.';
const NOT_APPLIED = 'We could not apply that code right now. Please try again.';
const CLOSED = 'This invoice cannot take a promo code now.';

const notApplied = (error: string): ApplyInvoicePromoResult => ({ success: false, error });

/**
 * The Apply button on the invoice page. Unlike the audit form's Apply this
 * is no preview: it is the Redemption, and the code is fixed on the invoice
 * when it succeeds. Rate-limited on the promo limiter, as the audit's is,
 * so a guessing script is slowed and a typo never spends the pay button's
 * budget.
 */
export const applyInvoicePromoCode = async (token: unknown, input: unknown): Promise<ApplyInvoicePromoResult> => {
  const parsedToken = documentTokenSchema.safeParse(token);
  const parsedInput = promoCodeInputSchema.safeParse(input);

  if (!parsedToken.success || !parsedInput.success) {
    return notApplied(NOT_A_PROMO_CODE);
  }

  try {
    if (!PromoRateLimiter.check(clientIp(await headers())).allowed) {
      return notApplied(TOO_MANY_TRIES);
    }

    const { kind } = await InvoicePaymentService.applyPromo(parsedToken.data, parsedInput.data);

    if (kind === 'applied') {
      return { success: true };
    }

    return notApplied(kind === 'invalid' ? NOT_A_PROMO_CODE : CLOSED);
  } catch (error) {
    logger.error('Invoice promo code failed', { err: error });

    return notApplied(NOT_APPLIED);
  }
};
