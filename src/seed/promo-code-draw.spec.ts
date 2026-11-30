/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { codesPerShapeFrom, drawPromoCodeLists, type RandomInt } from './promo-code-draw';
import { promoCodeShapesFrom } from './promo-code-shapes';
import { codesIn, promoCodeSeedsFrom } from './promo-codes';

const LETTERS = 'ABCDEFGH';

const LADDER = [
  { redemptions: 3, percent: 33 },
  { redemptions: 2, percent: 20 },
  { redemptions: 1, percent: 15 },
];

/** Made-up shapes, as everywhere in this repository: two flat, one tiered. */
const SHAPES = promoCodeShapesFrom(
  JSON.stringify([
    { prefix: 'XA', letters: LETTERS, length: 8, percent: 50 },
    { prefix: 'XB', letters: LETTERS, length: 8, ladder: LADDER },
    { prefix: 'XC', letters: LETTERS, length: 6, percent: 20 },
  ])
);

const MODULUS = 2 ** 31;

/** The same numbers on every run: a small generator, read from its high bits. */
const seeded = (seed: number): RandomInt => {
  let state = seed;

  return (max) => {
    state = (state * 1_103_515_245 + 12_345) % MODULUS;

    return Math.floor((state / MODULUS) * max);
  };
};

/** The given numbers first, each for a whole code, then `rest` for ever. */
const scripted = (perCode: readonly number[], lettersPerCode: number, rest: RandomInt): RandomInt => {
  const queue = perCode.flatMap((value) => Array.from({ length: lettersPerCode }, () => value));

  return (max) => queue.shift() ?? rest(max);
};

const draw = (
  overrides: Partial<Parameters<typeof drawPromoCodeLists>[0]> = {}
): ReturnType<typeof drawPromoCodeLists> =>
  drawPromoCodeLists({
    shapes: SHAPES,
    count: 4,
    taken: [],
    drawnOn: '2026-11-30',
    randomInt: seeded(7),
    ...overrides,
  });

const asLists = (lists: ReturnType<typeof drawPromoCodeLists>): { file: string; text: string }[] =>
  lists.map(({ name, text }) => ({ file: `${name}.md`, text }));

describe('drawPromoCodeLists', () => {
  it('puts the flat codes in one list and the tiered ones in another', () => {
    expect(draw().map(({ name, codes }) => [name, codes])).toEqual([
      ['promo-codes-flat', 8],
      ['promo-codes-tiered', 4],
    ]);
  });

  // The point of a list: `pnpm seed` reads it back, by the same shapes, as
  // the codes that were drawn and nothing else.
  it('writes lists the seed reads back as that many codes of each shape, each with its ladder', () => {
    const seeds = promoCodeSeedsFrom(asLists(draw()), SHAPES, '2026-11-30');

    expect(
      seeds.map(({ code, ladder }) => [code.slice(0, 2), code.length, ladder.map(({ percent }) => percent)])
    ).toEqual([
      ...Array.from({ length: 4 }, () => ['XA', 10, [50]]),
      ...Array.from({ length: 4 }, () => ['XC', 8, [20]]),
      ...Array.from({ length: 4 }, () => ['XB', 10, [33, 20, 15]]),
    ]);
  });

  it('draws every code once', () => {
    const codes = asLists(draw({ count: 40 })).flatMap((list) => codesIn(list, SHAPES));

    expect(new Set(codes).size).toBe(120);
  });

  it('writes no list for a kind no shape has', () => {
    const flatOnly = SHAPES.filter(({ ladder }) => ladder.length === 1);

    expect(draw({ shapes: flatOnly }).map(({ name }) => name)).toEqual(['promo-codes-flat']);
  });

  it('writes no list when there is no shape to draw from', () => {
    expect(draw({ shapes: [] })).toEqual([]);
  });

  it('says under each heading what a code of that kind gives', () => {
    const headings = draw().flatMap(({ text }) => text.split('\n').filter((line) => line.startsWith('## ')));

    expect(headings).toEqual([
      '## 50% off',
      '## 20% off',
      '## 33% off for 3 redemptions, then 20% off for 2 redemptions, then 15% off',
    ]);
  });

  it('says the day the codes were drawn', () => {
    expect(draw().map(({ text }) => text.includes('Drawn 2026-11-30'))).toEqual([true, true]);
  });

  it('numbers the codes of a kind from one', () => {
    const [flat] = draw({ shapes: SHAPES.slice(0, 1), count: 3 });
    const rows = flat?.text.split('\n').filter((line) => /^\| \d/.test(line)) ?? [];

    expect(rows.map((row) => row.replace(/`[A-Z0-9]+`/, '`…`'))).toEqual([
      '| 1   | `…` |',
      '| 2   | `…` |',
      '| 3   | `…` |',
    ]);
  });

  it('draws with the numbers it is handed and nothing else', () => {
    expect(draw({ randomInt: seeded(11) })).toEqual(draw({ randomInt: seeded(11) }));
  });

  // The first letter eight times over is `XAAAAAAAAA`, which a list already
  // holds: created once, it would keep the ladder it was first seeded with.
  it('draws again when a code is one the lists already hold', () => {
    const [flat] = draw({
      shapes: SHAPES.slice(0, 1),
      count: 1,
      taken: ['XAAAAAAAAA'],
      randomInt: scripted([0, 1], 8, seeded(7)),
    });

    expect(codesIn({ file: 'flat.md', text: flat?.text ?? '' }, SHAPES)).toEqual(['XABBBBBBBB']);
  });

  it('draws again when a code came up earlier in the same batch', () => {
    const [flat] = draw({ shapes: SHAPES.slice(0, 1), count: 2, randomInt: scripted([0, 0, 1], 8, seeded(7)) });

    expect(codesIn({ file: 'flat.md', text: flat?.text ?? '' }, SHAPES)).toEqual(['XAAAAAAAAA', 'XABBBBBBBB']);
  });

  // Where two shapes overlap the first wins (`shapeOf`), so a code drawn for
  // the second that the first also fits would be seeded with the wrong ladder.
  it('never draws a code an earlier shape would be read by', () => {
    const shapes = promoCodeShapesFrom(
      JSON.stringify([
        { prefix: 'XAA', letters: LETTERS, length: 7, percent: 50 },
        { prefix: 'XA', letters: LETTERS, length: 8, percent: 20 },
      ])
    );
    const lists = draw({ shapes, count: 30 });
    const seeds = promoCodeSeedsFrom(asLists(lists), shapes, '2026-11-30');

    expect(seeds.map(({ ladder }) => ladder[0]?.percent)).toEqual([
      ...Array.from({ length: 30 }, () => 50),
      ...Array.from({ length: 30 }, () => 20),
    ]);
  });

  // The error names the shape by where it stands, never by what it is: the
  // shapes are the owner's, and a terminal is not private.
  it('stops when a shape has no room, naming it by its place alone', () => {
    const shapes = promoCodeShapesFrom(
      JSON.stringify([
        { prefix: 'XA', letters: LETTERS, length: 8, percent: 50 },
        { prefix: 'XYZZY', letters: 'AB', length: 1, percent: 20 },
      ])
    );

    expect(() => draw({ shapes, count: 3 })).toThrow(
      'shape 2 has no room for 3 new codes: the lists hold its codes already, or an earlier shape reads them first'
    );
  });
});

describe('codesPerShapeFrom', () => {
  it('draws ten of each kind when no count is given', () => {
    expect(codesPerShapeFrom(undefined)).toBe(10);
  });

  it.each([
    ['1', 1],
    ['30', 30],
    ['500', 500],
  ])('reads %j as %i', (raw, count) => {
    expect(codesPerShapeFrom(raw)).toBe(count);
  });

  it.each(['0', '-3', '2.5', 'ten', '', '501'])('refuses %j', (raw) => {
    expect(() => codesPerShapeFrom(raw)).toThrow('--count takes a whole number from 1 to 500');
  });
});
