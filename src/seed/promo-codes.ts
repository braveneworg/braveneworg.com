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

/**
 * Every run of capitals and digits a list writes between backticks, in its
 * order: the codes, and whatever else the list explains in backticks.
 */
export const writtenIn = (text: string): string[] => [...text.matchAll(LISTED)].map(([, run = '']) => run);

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

  return writtenIn(text)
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
 * Lists with no shape to read them by give none: without one no string is
 * a code. The seed runs all the same (owner, 2026-11-30), and says which
 * lists it left unread (`unreadListsWarning`).
 *
 * Launch copy, not seeded content: the seed creates a code once and never
 * touches it again, so switching one off, offering one or editing a ladder
 * in the admin survives every re-seed (`GLOSSARY.md`, "Launch copy").
 */
export const promoCodeSeedsFrom = (
  lists: readonly PromoCodeList[],
  shapes: readonly PromoCodeShape[],
  seededOn: string
): PromoCodeSeed[] => {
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

/**
 * What the seed says when it has lists and no shape to read them by: the
 * variable and every list left unread, or nothing when there is nothing to
 * say. A seed that quietly made no code would look like one that had none
 * to make, so `scripts/seed.ts` logs this as a warning.
 */
export const unreadListsWarning = (
  lists: readonly PromoCodeList[],
  shapes: readonly PromoCodeShape[]
): string | undefined => {
  if (lists.length === 0 || shapes.length > 0) {
    return undefined;
  }

  return `PROMO_CODE_SHAPES names no shape, so no promo code was read from ${lists.map(({ file }) => file).join(', ')}`;
};
