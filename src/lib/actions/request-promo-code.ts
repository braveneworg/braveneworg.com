/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use server';

import { receiveSubmission } from '@/lib/lead-gate';
import { logger } from '@/lib/logger';
import { emailsAfterWrite } from '@/lib/services/emails-after-write';
import { EmailService } from '@/lib/services/EmailService';
import { PromoCodeService } from '@/lib/services/PromoCodeService';
import {
  PROMO_REQUEST_FIELDS,
  type PromoCodeRequestFormState,
  promoCodeRequestSchema,
} from '@/lib/validation/promo-code-request';

const NOT_SENT = 'Something went wrong and your code was not sent.';
const NONE_OFFERED = 'No promo code is on offer right now. Please try again later.';

/**
 * Refused without a token, like a contact message: the request is kept
 * nowhere, and branded mail to any typed address from the business's own
 * domain is an abuse vector (see `submit-audit-request.ts`).
 */
const GATE = {
  schema: promoCodeRequestSchema,
  fields: PROMO_REQUEST_FIELDS,
  unverified: 'refuse',
  messages: {
    tooMany: 'Too many requests from your connection. Please try again in a few minutes.',
    notAPerson: 'We could not confirm the request came from a person. Turn on JavaScript and try again.',
  },
} as const;

/**
 * The request-a-code modal's action. The lead gate parses, checks the
 * honeypot, the rate limit and Turnstile; what is left is two emails: the
 * offered code to the visitor, and who asked to the owner. The visitor's
 * email is the delivery, so its failure is reported as such; the owner's is
 * logged and the visitor still has their code. Nothing is stored.
 */
export const requestPromoCode = async (
  _previous: PromoCodeRequestFormState,
  formData: FormData
): Promise<PromoCodeRequestFormState> => {
  let email: string | undefined;

  try {
    const outcome = await receiveSubmission(formData, GATE);

    if (outcome.kind === 'answered') {
      return outcome.state;
    }

    ({ email } = outcome.data);
    const offered = await PromoCodeService.offered();

    if (!offered) {
      logger.error('Promo code requested, but no code is offered', { email });

      return { success: false, error: NONE_OFFERED };
    }

    await EmailService.sendPromoCode(email, offered);

    await emailsAfterWrite(
      'Promo code sent, but the owner was not told',
      { email },
      EmailService.sendPromoCodeRequested(email, offered)
    );

    return { success: true };
  } catch (error) {
    logger.error('Promo code not sent', { err: error, ...(email ? { email } : {}) });

    return { success: false, error: NOT_SENT };
  }
};
