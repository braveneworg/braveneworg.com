/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { promoCodeShapesFrom, shapeOf } from './promo-code-shapes';

const FLAT = { prefix: 'FF', letters: 'CDFHJKMNPRTVWX', length: 5, percent: 50 };

const TIERED = {
  prefix: 'EA',
  letters: 'CDFHJKMNPRTVWX',
  length: 5,
  ladder: [
    { redemptions: 3, percent: 33 },
    { redemptions: 3, percent: 20 },
  ],
};

const shapesOf = (...entries: object[]): ReturnType<typeof promoCodeShapesFrom> =>
  promoCodeShapesFrom(JSON.stringify(entries));

describe('promoCodeShapesFrom', () => {
  // The variable is the owner's, set on the machine that seeds. A site that only serves needs none.
  it.each([undefined, '', '   '])('names no shape when the variable is %j', (raw) => {
    expect(promoCodeShapesFrom(raw)).toEqual([]);
  });

  it('reads a flat shape as a one-step ladder at its percent', () => {
    expect(shapesOf(FLAT)).toEqual([
      { prefix: 'FF', letters: 'CDFHJKMNPRTVWX', length: 5, ladder: [{ redemptions: 1, percent: 50 }] },
    ]);
  });

  it('reads a shape with a ladder as written', () => {
    expect(shapesOf(TIERED).map(({ ladder }) => ladder)).toEqual([TIERED.ladder]);
  });

  it('keeps the shapes in the order they are written', () => {
    expect(shapesOf(TIERED, FLAT).map(({ prefix }) => prefix)).toEqual(['EA', 'FF']);
  });

  it('reads a shape with no prefix', () => {
    expect(shapesOf({ ...FLAT, prefix: '', length: 8 }).map(({ prefix }) => prefix)).toEqual(['']);
  });

  it('refuses text that is not JSON, without repeating it', () => {
    expect(() => promoCodeShapesFrom('FF=50')).toThrow('PROMO_CODE_SHAPES is not valid JSON');
  });

  it.each([
    ['not a list', { ...FLAT }],
    ['a lower-case prefix', [{ ...FLAT, prefix: 'ff' }]],
    ['letters that are not capitals or digits', [{ ...FLAT, letters: 'CD-F' }]],
    ['one letter to draw from', [{ ...FLAT, letters: 'C' }]],
    ['no length', [{ prefix: 'FF', letters: 'CDF', percent: 50 }]],
    ['a length that is not a whole number', [{ ...FLAT, length: 5.5 }]],
    ['neither a percent nor a ladder', [{ prefix: 'FF', letters: 'CDF', length: 5 }]],
    ['both a percent and a ladder', [{ ...TIERED, percent: 50 }]],
    ['an empty ladder', [{ ...TIERED, ladder: [] }]],
    ['a percent of 100', [{ ...FLAT, percent: 100 }]],
    ['a percent of 0', [{ ...FLAT, percent: 0 }]],
    ['a step with no redemptions', [{ ...TIERED, ladder: [{ redemptions: 0, percent: 20 }] }]],
    ['a field it does not know', [{ ...FLAT, discount: 50 }]],
  ])('refuses %s', (_reason, value) => {
    expect(() => promoCodeShapesFrom(JSON.stringify(value))).toThrow(/^PROMO_CODE_SHAPES/);
  });

  // The site takes a code of six to 32 characters: a shape outside that makes codes nobody can redeem.
  it.each([
    ['shorter than the site accepts', { ...FLAT, length: 3 }],
    ['longer than the site accepts', { ...FLAT, length: 31 }],
  ])('refuses a shape whose codes are %s', (_reason, entry) => {
    expect(() => shapesOf(entry)).toThrow(/^PROMO_CODE_SHAPES/);
  });

  it('says which shape and which field is wrong', () => {
    expect(() => shapesOf(FLAT, { ...FLAT, percent: 0 })).toThrow(/shape 2, percent/);
  });
});

describe('shapeOf', () => {
  const shapes = shapesOf(TIERED, FLAT);

  it('finds the shape a code has', () => {
    expect(shapeOf('FFKWTMC', shapes)?.prefix).toBe('FF');
  });

  it.each([
    ['another prefix', 'XXKWTMC'],
    ['a letter the shape does not draw from', 'FFKWTMA'],
    ['a digit for a letter', 'FFKWTM0'],
    ['one letter too few', 'FFKWTM'],
    ['one letter too many', 'FFKWTMCC'],
    ['nothing', ''],
  ])('finds none for %s', (_reason, code) => {
    expect(shapeOf(code, shapes)).toBeUndefined();
  });

  it('finds none when there is no shape', () => {
    expect(shapeOf('FFKWTMC', [])).toBeUndefined();
  });

  // Two shapes may overlap (a prefix that opens another's): the one written first wins.
  it('takes the first shape that fits', () => {
    const overlapping = shapesOf({ ...FLAT, percent: 20 }, FLAT);

    expect(shapeOf('FFKWTMC', overlapping)?.ladder).toEqual([{ redemptions: 1, percent: 20 }]);
  });
});
