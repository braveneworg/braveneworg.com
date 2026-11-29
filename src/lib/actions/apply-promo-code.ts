/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use server';

import { headers } from 'next/headers';

import { clientIp } from '@/lib/client-ip';
import { logger } from '@/lib/logger';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { PromoCodeService, type PromoQuote } from '@/lib/services/PromoCodeService';
import { PromoRateLimiter } from '@/lib/services/RateLimiter';
import { NOT_A_PROMO_CODE, promoCodeInputSchema } from '@/lib/validation/promo-code';

/** What the Apply button gets back: the quote, or a message for beside the field. */
export type ApplyPromoCodeResult = { success: true; quote: PromoQuote } | { success: false; error: string };

const TOO_MANY = 'Too many tries from your connection. Please try again in a few minutes.';
const UNAVAILABLE = 'We could not check that code right now. Please try again.';

const refused = (error: string): ApplyPromoCodeResult => ({ success: false, error });

/**
 * The Apply button's action: a preview of the price with a code, before the
 * request is stored. Nothing is redeemed here; the submission reads the code
 * again and fixes the discount then. Rate-limited on its own limiter, so a
 * guessing script is slowed and a typo never spends the lead gate's budget.
 */
export const applyPromoCode = async (input: unknown): Promise<ApplyPromoCodeResult> => {
  const parsed = promoCodeInputSchema.safeParse(input);

  if (!parsed.success) {
    return refused(NOT_A_PROMO_CODE);
  }

  try {
    if (!PromoRateLimiter.check(clientIp(await headers())).allowed) {
      return refused(TOO_MANY);
    }

    const quote = await PromoCodeService.quote(parsed.data, await AuditPaymentService.price());

    return quote ? { success: true, quote } : refused(NOT_A_PROMO_CODE);
  } catch (error) {
    logger.error('Promo code check failed', { err: error });

    return refused(UNAVAILABLE);
  }
};
