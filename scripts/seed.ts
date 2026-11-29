/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Seeds the CMS with the business-plan copy, packages and towns. Safe to run
 * again: every document is matched by slug and updated in place, except blog
 * posts and promo codes, which are created once and then left to the admin.
 *
 * The promo codes are not in the repository: they are read from the Markdown
 * files in the folder `PROMO_CODES_DIR` names, by the shapes
 * `PROMO_CODE_SHAPES` names, and with no folder named the seed creates none.
 *
 *   pnpm seed        # reads .env through `tsx --env-file`
 */
import config from '@payload-config';
import { getPayload } from 'payload';

import { promoCodeShapesFrom } from '@/seed/promo-code-shapes';
import { promoCodeSeedsFrom } from '@/seed/promo-codes';
import { runSeed } from '@/seed/run';

import { readPromoCodeFiles } from './promo-codes/files';

const ISO_DAY_LENGTH = 10;

const payload = await getPayload({ config });

try {
  const lists = await readPromoCodeFiles(process.env.PROMO_CODES_DIR);
  const shapes = promoCodeShapesFrom(process.env.PROMO_CODE_SHAPES);
  const today = new Date().toISOString().slice(0, ISO_DAY_LENGTH);
  const summary = await runSeed(payload, { promoCodes: promoCodeSeedsFrom(lists, shapes, today) });
  payload.logger.info({ summary }, 'Seed complete');
  process.exit(0);
} catch (error) {
  payload.logger.error({ err: error }, 'Seed failed');
  process.exit(1);
}
