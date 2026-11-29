/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { NumberField, NumberFieldSingleValidation } from 'payload';

import { type PriceField, priceToken } from '@/lib/price-tokens';

const MINIMUM_DOLLARS = 1;

/** A price setting is a whole number of dollars: Stripe charges the audit's, and the site writes each as given. */
export const validatePrice: NumberFieldSingleValidation = (value) =>
  typeof value === 'number' && Number.isInteger(value) && value >= MINIMUM_DOLLARS
    ? true
    : `Enter a whole number of dollars, ${MINIMUM_DOLLARS} or more.`;

interface PriceFieldOptions {
  name: PriceField;
  label: string;
  /** The business plan's price, which the setting holds until the owner changes it. */
  planPrice: number;
  /** What the price is for; the unit and the token to write in copy are added after it. */
  description: string;
}

/**
 * One price setting. It starts at the business plan's price, so the site and
 * the audit's charge have a price before the owner has ever saved one.
 */
export const priceField = ({ name, label, planPrice, description }: PriceFieldOptions): NumberField => ({
  name,
  label,
  type: 'number',
  required: true,
  defaultValue: planPrice,
  validate: validatePrice,
  admin: {
    step: 1,
    description: `${description} US dollars, no symbol or commas. Write ${priceToken(name)} in any copy to show it.`,
  },
});
