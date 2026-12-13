/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { z } from 'zod';

import { type LadderStep, PROMO_CODE_MAX_LENGTH, PROMO_CODE_MIN_LENGTH } from '@/lib/promo-code';

/**
 * One kind of promo code: what it starts with, the letters the rest is drawn
 * from, how many of them, and the ladder a code of this kind runs.
 *
 * The shapes are the owner's and no part of this repository, which is
 * public: the site itself knows only a code's outline (`src/lib/promo-code.ts`).
 * They are written as JSON in `PROMO_CODE_SHAPES`, set on the machine that
 * seeds, and tell the seed which strings in the owner's lists are codes and
 * what each gives.
 */
export interface PromoCodeShape {
  /** What every code of this kind starts with; may be empty. */
  prefix: string;
  /** The letters and digits the rest of the code is drawn from. */
  letters: string;
  /** How many of them follow the prefix. */
  length: number;
  ladder: LadderStep[];
}

const VARIABLE = 'PROMO_CODE_SHAPES';

const CAPITALS_AND_DIGITS = /^[A-Z0-9]*$/;

const MIN_LETTERS = 2;

/** The collection's own limits (`PromoCodes.ts`, "ladder"): a redemption or more, and never the whole price. */
const MAX_PERCENT = 99;

const percent = z.number().int().min(1).max(MAX_PERCENT);

const step = z.strictObject({ redemptions: z.number().int().min(1), percent });

const fields = z.strictObject({
  prefix: z.string().regex(CAPITALS_AND_DIGITS, 'capitals and digits only'),
  letters: z.string().regex(CAPITALS_AND_DIGITS, 'capitals and digits only').min(MIN_LETTERS),
  length: z.number().int().min(1),
  percent: percent.optional(),
  ladder: z.array(step).min(1).optional(),
});

/** A flat code is a one-step ladder at its percent (`GLOSSARY.md`, "Ladder"). */
const ladderOf = (flat: number | undefined, ladder: LadderStep[] | undefined): LadderStep[] | undefined =>
  flat === undefined ? ladder : [{ redemptions: 1, percent: flat }];

/**
 * One entry of the variable: a `percent` for a flat code or a `ladder` for
 * one that steps down, never both, and a length the site accepts, since a
 * code outside the outline could be seeded and never redeemed.
 */
const entry = fields.transform(({ prefix, letters, length, percent: flat, ladder }, context): PromoCodeShape => {
  const total = prefix.length + length;
  const steps = ladderOf(flat, ladder);

  if (total < PROMO_CODE_MIN_LENGTH || total > PROMO_CODE_MAX_LENGTH) {
    context.addIssue({
      code: 'custom',
      path: ['length'],
      message: `a code is ${PROMO_CODE_MIN_LENGTH} to ${PROMO_CODE_MAX_LENGTH} characters, prefix included`,
    });
  }

  if (!steps || (flat !== undefined && ladder)) {
    context.addIssue({ code: 'custom', path: ['percent'], message: 'give a percent or a ladder, and not both' });

    return z.NEVER;
  }

  return { prefix, letters, length, ladder: steps };
});

const entries = z.array(entry);

/** "shape 2, percent: …": where an entry is wrong, counted from 1 as a person would. The value itself is never repeated. */
const describeIssue = ({ path, message }: z.core.$ZodIssue): string => {
  const [index, ...rest] = path;
  const where = typeof index === 'number' ? [`shape ${index + 1}`, ...rest].join(', ') : 'the list';

  return `${VARIABLE}: ${where}: ${message}`;
};

const parseJson = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`${VARIABLE} is not valid JSON`);
  }
};

/**
 * The shapes the variable names, in its order. Unset or blank names none:
 * a site that only serves needs none, and a seed with none runs and makes
 * no code. Anything else that is not a list of shapes stops the seed with
 * the entry and the field that is wrong.
 */
export const promoCodeShapesFrom = (raw: string | undefined): PromoCodeShape[] => {
  if (!raw?.trim()) {
    return [];
  }

  const parsed = entries.safeParse(parseJson(raw));

  if (!parsed.success) {
    throw new Error(parsed.error.issues.map(describeIssue).join('\n'));
  }

  return parsed.data;
};

/** Letter by letter, since a pattern built from the owner's letters is one the linter refuses. */
const drawnFrom = (letters: string, body: string): boolean =>
  Array.from(body).every((letter) => letters.includes(letter));

const fits = (code: string, { prefix, letters, length }: PromoCodeShape): boolean =>
  code.length === prefix.length + length && code.startsWith(prefix) && drawnFrom(letters, code.slice(prefix.length));

/** The shape a code has: the first that fits, so where two overlap the one written first wins. */
export const shapeOf = (code: string, shapes: readonly PromoCodeShape[]): PromoCodeShape | undefined =>
  shapes.find((shape) => fits(code, shape));
