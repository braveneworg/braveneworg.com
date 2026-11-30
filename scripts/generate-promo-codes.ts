/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Draws new promo codes from the shapes `PROMO_CODE_SHAPES` names and writes
 * them as new lists into the folder `PROMO_CODES_DIR` names: the flat codes
 * in `promo-codes-flat-v<n>.md`, the tiered ones in
 * `promo-codes-tiered-v<n>.md`, where `<n>` is the version after the
 * folder's newest (2 beside lists that carry none). `pnpm seed` then reads
 * the new lists and leaves the older ones unread.
 *
 * Prints where the lists went and how many codes each holds, and never a
 * code or a shape. Touches no database: a code works once the seed has
 * created it.
 *
 *   pnpm generate:promo-codes              # ten codes of each shape
 *   pnpm generate:promo-codes --count 30   # reads .env through `tsx --env-file`
 */
import { randomInt } from 'node:crypto';
import { parseArgs } from 'node:util';

import { codesPerShapeFrom, drawPromoCodeLists } from '@/seed/promo-code-draw';
import { promoCodeShapesFrom } from '@/seed/promo-code-shapes';
import { writtenIn } from '@/seed/promo-codes';

import { nextListVersion, readEveryPromoCodeFile, writePromoCodeFiles } from './promo-codes/files';

const ISO_DAY_LENGTH = 10;

const NO_SHAPE = 'PROMO_CODE_SHAPES names no shape, so there is nothing to draw a code from';

try {
  const { values } = parseArgs({ options: { count: { type: 'string' } } });
  const count = codesPerShapeFrom(values.count);
  const shapes = promoCodeShapesFrom(process.env.PROMO_CODE_SHAPES);

  if (shapes.length === 0) {
    throw new Error(NO_SHAPE);
  }

  const dir = process.env.PROMO_CODES_DIR;
  const existing = await readEveryPromoCodeFile(dir);
  const lists = drawPromoCodeLists({
    shapes,
    count,
    taken: existing.flatMap(({ text }) => writtenIn(text)),
    drawnOn: new Date().toISOString().slice(0, ISO_DAY_LENGTH),
    randomInt,
  });
  const written = await writePromoCodeFiles({
    dir,
    repositoryRoot: process.cwd(),
    version: nextListVersion(existing),
    lists,
  });

  for (const [index, target] of written.entries()) {
    console.info(`${lists.at(index)?.codes} codes written to ${target}`);
  }

  console.info('pnpm seed reads these lists from now on, and leaves the older ones unread.');
} catch (error) {
  // The message alone: a stack would add nothing, and neither it nor the message holds a code or a shape.
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
