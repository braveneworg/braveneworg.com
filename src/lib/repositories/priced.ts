/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { CACHE_TAGS } from '@/lib/cache-tags';
import { type Prices, resolvePriceTokens } from '@/lib/price-tokens';

import { getPayloadClient } from './payload-client';

/**
 * The tag every cached read of priced content carries beside its own, so a
 * price changed in the Pricing global expires each read that wrote the old one.
 */
export const PRICED_TAG = CACHE_TAGS.pricing;

const readPrices = async (): Promise<Prices> => {
  'use cache';
  cacheTag(PRICED_TAG);
  cacheLife('days');

  return (await getPayloadClient()).findGlobal({ slug: 'pricing', depth: 0, overrideAccess: false });
};

/**
 * `content` with every price token written as the price the owner set. Every
 * reader passes what it read through here, so no page, feed or search markup
 * can show a token or a price that is out of date.
 */
export const priced = async <TContent>(content: TContent): Promise<TContent> =>
  resolvePriceTokens(content, await readPrices());
