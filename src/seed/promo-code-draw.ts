/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { z } from 'zod';

import type { LadderStep } from '@/lib/promo-code';

import { type PromoCodeShape, shapeOf } from './promo-code-shapes';

/**
 * Drawing new promo codes from the owner's shapes, and writing them as the
 * lists the seed reads (`promo-codes.ts`): what `pnpm generate:promo-codes`
 * does before it writes a file. Pure: the shapes, the codes already listed,
 * the day and the random numbers are all handed in, so no code and no shape
 * is ever in this repository, which is public.
 */

/** A whole number from 0 up to, and not including, `max`. `randomInt` of `node:crypto` in the script. */
export type RandomInt = (max: number) => number;

/** A list of new codes: its name, with no version or extension yet, its text, and how many codes it holds. */
export interface DrawnList {
  name: string;
  text: string;
  codes: number;
}

interface Draw {
  shapes: readonly PromoCodeShape[];
  /** How many codes of each shape. */
  count: number;
  /** What the owner's lists already write between backticks, so no code is drawn twice. */
  taken: readonly string[];
  /** The day of the drawing, as `2026-11-30`. */
  drawnOn: string;
  /** Must be unguessable where the codes are real: a code is a credential. */
  randomInt: RandomInt;
}

const DEFAULT_CODES_PER_SHAPE = 10;

const MAX_CODES_PER_SHAPE = 500;

const COUNT_REFUSED = `--count takes a whole number from 1 to ${MAX_CODES_PER_SHAPE}`;

const codesPerShape = z.coerce.number().int().min(1).max(MAX_CODES_PER_SHAPE);

/**
 * How many codes of each shape `--count` asks for: ten when it is left out.
 * Blank is refused with everything else that is no count, since `Number('')`
 * is 0 and would read as one.
 */
export const codesPerShapeFrom = (raw: string | undefined): number => {
  if (raw === undefined) {
    return DEFAULT_CODES_PER_SHAPE;
  }

  const parsed = codesPerShape.safeParse(raw.trim() || Number.NaN);

  if (!parsed.success) {
    throw new Error(COUNT_REFUSED);
  }

  return parsed.data;
};

/** The two lists the owner keeps: codes at one percent, and codes that step down. */
const KINDS = [
  { name: 'promo-codes-flat', title: 'Flat promo codes', isOfKind: (steps: number) => steps === 1 },
  { name: 'promo-codes-tiered', title: 'Tiered promo codes', isOfKind: (steps: number) => steps > 1 },
] as const;

/** Tries for each code wanted before a shape is said to have no room. A shape with letters enough needs one. */
const TRIES_PER_CODE = 100;

const drawOne = ({ prefix, letters, length }: PromoCodeShape, randomInt: RandomInt): string =>
  prefix + Array.from({ length }, () => letters.charAt(randomInt(letters.length))).join('');

/** A shape, where it stands in `PROMO_CODE_SHAPES` counted from 1, and the codes drawn for it. */
interface DrawnShape {
  shape: PromoCodeShape;
  codes: string[];
}

/**
 * The codes of one shape: none that is `used`, and none an earlier shape
 * would be read by, since that shape's ladder is the one the seed would
 * give it (`shapeOf`). Every code drawn joins `used`.
 */
const drawShape = (
  shape: PromoCodeShape,
  place: number,
  { shapes, count, randomInt }: Draw,
  used: Set<string>
): string[] => {
  const codes: string[] = [];

  for (let tries = 0; codes.length < count && tries < count * TRIES_PER_CODE; tries += 1) {
    const code = drawOne(shape, randomInt);

    if (!used.has(code) && shapeOf(code, shapes) === shape) {
      used.add(code);
      codes.push(code);
    }
  }

  if (codes.length < count) {
    // By its place alone: the shape is the owner's, and a terminal is not private.
    throw new Error(
      `shape ${place} has no room for ${count} new codes: the lists hold its codes already, or an earlier shape reads them first`
    );
  }

  return codes;
};

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

/** "33% off for 3 redemptions, then 20% off": after its last step a code stays at that percent. */
const describeLadder = (ladder: readonly LadderStep[]): string =>
  ladder
    .map(({ redemptions, percent }, index) =>
      index === ladder.length - 1 ? `${percent}% off` : `${percent}% off for ${plural(redemptions, 'redemption')}`
    )
    .join(', then ');

const NUMBER_HEADING = '#';
const NUMBER_WIDTH = 3;
const CODE_HEADING = 'Code';

/** A heading and a table, each code between backticks: what `codesIn` reads back. */
const section = ({ shape, codes }: DrawnShape): string => {
  const width = Math.max(CODE_HEADING.length, ...codes.map((code) => code.length + 2));
  const row = (number: string, code: string): string => `| ${number.padEnd(NUMBER_WIDTH)} | ${code.padEnd(width)} |`;

  return [
    `## ${describeLadder(shape.ladder)}`,
    '',
    row(NUMBER_HEADING, CODE_HEADING),
    row('-'.repeat(NUMBER_WIDTH), '-'.repeat(width)),
    ...codes.map((code, index) => row(String(index + 1), `\`${code}\``)),
  ].join('\n');
};

/**
 * The list of one kind. Nothing but a code goes between backticks: a run
 * there as long as a code would be read as one, and stop the seed.
 */
const listText = (title: string, drawn: readonly DrawnShape[], { count, drawnOn }: Draw): string =>
  [
    `# ${title}`,
    '',
    `Drawn ${drawnOn} by pnpm generate:promo-codes, ${count} of each kind. A code works once pnpm seed has created it.`,
    '',
    drawn.map(section).join('\n\n'),
    '',
  ].join('\n');

/**
 * New codes, `count` of every shape, as the lists to write: the flat ones
 * in one and the tiered ones in another, and no list for a kind no shape
 * has. Read back by the same shapes, a list gives exactly the codes drawn
 * for it, each with the ladder of its shape.
 */
export const drawPromoCodeLists = (draw: Draw): DrawnList[] => {
  const used = new Set(draw.taken);
  const drawn = draw.shapes.map((shape, index): DrawnShape => ({
    shape,
    codes: drawShape(shape, index + 1, draw, used),
  }));

  return KINDS.map(({ name, title, isOfKind }) => ({
    name,
    title,
    ofKind: drawn.filter(({ shape }) => isOfKind(shape.ladder.length)),
  }))
    .filter(({ ofKind }) => ofKind.length > 0)
    .map(({ name, title, ofKind }) => ({
      name,
      text: listText(title, ofKind, draw),
      codes: ofKind.reduce((total, { codes }) => total + codes.length, 0),
    }));
};
