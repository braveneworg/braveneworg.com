/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { formatUsd } from '@/lib/format-usd';

/**
 * The prices the owner sets in the Pricing global, by field name. Copy never
 * states one of them; it names the field in double braces, a price token, and
 * the repositories write the current price in its place.
 */
export const PRICE_FIELDS = [
  'auditPrice',
  'launchSitePrice',
  'rebuildPrice',
  'growthSitePrice',
  'carePlanEssentialPrice',
  'carePlanPlusPrice',
] as const;

export type PriceField = (typeof PRICE_FIELDS)[number];

/** What a price setting can hold; one the owner has not saved yet is missing. */
export type Prices = Partial<Record<PriceField, number | null>>;

/**
 * The "Services and pricing" table of the owner's business plan, in US
 * dollars: what each price setting holds until the owner changes it.
 */
export const PLAN_PRICES: Record<PriceField, number> = {
  auditPrice: 250,
  launchSitePrice: 4500,
  rebuildPrice: 8500,
  growthSitePrice: 14000,
  carePlanEssentialPrice: 149,
  carePlanPlusPrice: 299,
};

/** `'auditPrice'` → `'{{auditPrice}}'`: what copy writes where the audit's price belongs. */
export const priceToken = (field: PriceField): string => `{{${field}}}`;

const TOKEN = /\{\{\s*(\w+)\s*\}\}/g;
const OPENING = '{{';

const isPriceField = (name: string): name is PriceField => PRICE_FIELDS.some((field) => field === name);

/** Each price that is set, as the site writes it: `'auditPrice'` → `'$250'`. */
const amountsOf = (prices: Prices): Map<string, string> =>
  new Map(
    Object.entries(prices).flatMap(([name, amount]): [string, string][] =>
      isPriceField(name) && typeof amount === 'number' ? [[name, formatUsd(amount)]] : []
    )
  );

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const resolve = (value: unknown, amounts: Map<string, string>): unknown => {
  if (typeof value === 'string') {
    return value.includes(OPENING) ? value.replace(TOKEN, (token, name: string) => amounts.get(name) ?? token) : value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => resolve(item, amounts));
  }

  return isRecord(value)
    ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolve(item, amounts)]))
    : value;
};

/**
 * A copy of `content` with every price token in every string, at any depth,
 * written as its price: `'from {{launchSitePrice}}'` → `'from $4,500'`. A
 * token that names no price, or a price that is not set, stays as written.
 */
export const resolvePriceTokens = <TContent>(content: TContent, prices: Prices): TContent =>
  resolve(content, amountsOf(prices)) as TContent;
