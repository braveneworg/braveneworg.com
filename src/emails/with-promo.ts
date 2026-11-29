/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { StoredPromo } from '@/lib/promo-code';

/** `"$167.50"` → `"$167.50 with promo code EAKWTMC (33% off)"`: how the owner's paid email names a discount. */
export const withPromo = (price: string, promo: StoredPromo | undefined): string =>
  promo ? `${price} with promo code ${promo.code} (${promo.percent}% off)` : price;
