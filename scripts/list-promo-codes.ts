/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Lists the available promo codes: every code that is switched on in the
 * admin, with its standing ("4 redemptions, step 2 of 3: 20% off next"),
 * whether it is the one the site offers, and its note. Reads only; nothing
 * is written.
 *
 *   pnpm list:promo-codes        # reads .env through `tsx --env-file`
 */
import config from '@payload-config';
import { getPayload } from 'payload';

import { findAvailablePromoCodes, formatPromoCodeListing } from './promo-codes/listing';

const payload = await getPayload({ config });

try {
  console.info(formatPromoCodeListing(await findAvailablePromoCodes(payload)));
  process.exit(0);
} catch (error) {
  payload.logger.error({ err: error }, 'Listing the promo codes failed');
  process.exit(1);
}
