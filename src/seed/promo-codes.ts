/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { RequiredDataFromCollectionSlug } from 'payload';

import { type PromoCodeShape, shapeOf } from './promo-code-shapes';

export type PromoCodeSeed = RequiredDataFromCollectionSlug<'promo-codes'>;

/**
 * One of the owner's lists of codes: a file's name and its text. The lists
 * are no part of this repository, which is public: a code that works on the
 * site is a secret. `scripts/seed.ts` reads them from the folder
 * `PROMO_CODES_DIR` names and hands them here, with the shapes
 * `PROMO_CODE_SHAPES` names (`promo-code-shapes.ts`).
 */
export interface PromoCodeList {
  file: string;
  text: string;
}

/** What a list writes between backticks that could be a code: capitals and digits, nothing else. */
const LISTED = /`([A-Z0-9]+)`/g;

const codeLength = ({ prefix, length }: PromoCodeShape): number => prefix.length + length;

/** A code a list names, with the shape it has. */
interface ListedCode {
  code: string;
  shape: PromoCodeShape;
}

/**
 * The codes a list names, in its order: every run of capitals and digits
 * between backticks that is as long as a code of some shape. The lists
 * explain themselves in backticks too (a prefix, a path), and those are left
 * alone. A run of the right length that fits no shape (an `O` for a `0`, a
 * prefix no discount has) stops the seed: a typo would otherwise be a code
 * nobody can redeem, or one that is silently missing.
 */
const listedIn = ({ file, text }: PromoCodeList, shapes: readonly PromoCodeShape[]): ListedCode[] => {
  const lengths = new Set(shapes.map(codeLength));

  return [...text.matchAll(LISTED)]
    .map(([, code = '']) => code)
    .filter((code) => lengths.has(code.length))
    .map((code) => {
      const shape = shapeOf(code, shapes);

      if (!shape) {
        throw new Error(`${code} in ${file} is not a promo code`);
      }

      return { code, shape };
    });
};

/** The codes a list names, in its order (see `listedIn`). */
export const codesIn = (list: PromoCodeList, shapes: readonly PromoCodeShape[]): string[] =>
  listedIn(list, shapes).map(({ code }) => code);

/**
 * What the seed creates for the owner's lists: every code with the ladder
 * of its shape, switched on, none offered on the site until the owner flags
 * one, and a note of the day and the list. A code two lists name is seeded
 * once, under the first.
 *
 * Lists with no shape to read them by stop the seed: without one no string
 * is a code, and a seed that quietly made none would look like one that had
 * none to make.
 *
 * Launch copy, not seeded content: the seed creates a code once and never
 * touches it again, so switching one off, offering one or editing a ladder
 * in the admin survives every re-seed (`CONTEXT.md`, "Launch copy").
 */
export const promoCodeSeedsFrom = (
  lists: readonly PromoCodeList[],
  shapes: readonly PromoCodeShape[],
  seededOn: string
): PromoCodeSeed[] => {
  const [first] = lists;

  if (first && shapes.length === 0) {
    throw new Error(`PROMO_CODE_SHAPES names no shape, so no code in ${first.file} can be read`);
  }

  const seeds = new Map<string, PromoCodeSeed>();

  for (const list of lists) {
    for (const { code, shape } of listedIn(list, shapes)) {
      if (!seeds.has(code)) {
        seeds.set(code, {
          code,
          ladder: shape.ladder,
          active: true,
          offered: false,
          note: `Seeded ${seededOn}. Listed in ${list.file}.`,
        });
      }
    }
  }

  return [...seeds.values()];
};
