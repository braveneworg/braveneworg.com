/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { discountedAmount, looksLikePromoCode, normalisePromoCode, percentAfter } from '@/lib/promo-code';
import { PromoCodesRepository } from '@/lib/repositories/PromoCodesRepository';

/** What a code is worth to the next redemption: the percent, and the price after it. */
export interface PromoQuote {
  /** The code as stored, which is how the form shows it. */
  code: string;
  percent: number;
  /** US dollars, after the discount. */
  amount: number;
}

/** The offered code as the request-a-code email describes it. */
export interface OfferedCode {
  code: string;
  /** The percent the next redemption gets. */
  percent: number;
  /** Whether that percent steps down as the code is used. */
  tiered: boolean;
}

/**
 * The percent the next redemption of a code gets, from its ladder and a live
 * count of the audit requests that hold it. An unknown or switched-off code
 * has no quote. A string that could never be a code never reaches the
 * database.
 */
const quote = async (input: string, fullAmount: number): Promise<PromoQuote | null> => {
  const code = normalisePromoCode(input);

  if (!looksLikePromoCode(code)) {
    return null;
  }

  const promo = await PromoCodesRepository.findActiveByCode(code);

  if (!promo) {
    return null;
  }

  const percent = percentAfter(promo.ladder, await PromoCodesRepository.countRedemptions(code));

  return { code, percent, amount: discountedAmount(fullAmount, percent) };
};

/** The one code the site hands out, at the step it is on now; null when the owner offers none. */
const offered = async (): Promise<OfferedCode | null> => {
  const promo = await PromoCodesRepository.findOffered();

  if (!promo) {
    return null;
  }

  const percent = percentAfter(promo.ladder, await PromoCodesRepository.countRedemptions(promo.code));

  return { code: promo.code, percent, tiered: promo.ladder.length > 1 };
};

export const PromoCodeService = { quote, offered };
