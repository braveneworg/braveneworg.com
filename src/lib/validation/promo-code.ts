/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { z } from 'zod';

import { looksLikePromoCode, normalisePromoCode } from '@/lib/promo-code';

// Same reason as `form-fields.ts`: Zod 4 would probe `eval`, which the CSP refuses.
z.config({ jitless: true });

/** Room for a code typed with spaces or dashes between its groups, and no more. */
const INPUT_MAX = 40;

export const NOT_A_PROMO_CODE = 'That code is not valid.';

/**
 * The promo code field of the audit form: optional, read the way the form
 * shows it, and refused when it could never be a code. This runs in the
 * browser, which knows a code's outline and no more: whether the code
 * exists is the server's to say.
 */
export const promoCodeField = z
  .string()
  .trim()
  .max(INPUT_MAX, NOT_A_PROMO_CODE)
  .optional()
  .transform((value, context) => {
    const code = normalisePromoCode(value ?? '');

    if (code === '') {
      return undefined;
    }

    if (!looksLikePromoCode(code)) {
      context.addIssue({ code: 'custom', message: NOT_A_PROMO_CODE });
      return z.NEVER;
    }

    return code;
  });

/** What the Apply button sends: whatever was typed, bounded. The service reads it. */
export const promoCodeInputSchema = z.string().max(INPUT_MAX);
