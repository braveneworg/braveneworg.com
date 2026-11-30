/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { readFileSync } from 'node:fs';

import { promoCodeShapesFrom } from './promo-code-shapes';
import { codesIn, promoCodeSeedsFrom, unreadListsWarning } from './promo-codes';

const LETTERS = 'CDFHJKMNPRTVWX';

const TIERED_LADDER = [
  { redemptions: 3, percent: 33 },
  { redemptions: 3, percent: 20 },
  { redemptions: 3, percent: 15 },
];

/** The made-up shapes of the made-up codes below: one tiered, four flat. */
const SHAPES = promoCodeShapesFrom(
  JSON.stringify([
    { prefix: 'EA', letters: LETTERS, length: 5, ladder: TIERED_LADDER },
    { prefix: 'FF', letters: LETTERS, length: 5, percent: 50 },
    { prefix: 'TH', letters: LETTERS, length: 5, percent: 33 },
    { prefix: 'TW', letters: LETTERS, length: 5, percent: 20 },
    { prefix: 'FT', letters: LETTERS, length: 5, percent: 15 },
  ])
);

/** `PROMO_CODE_SHAPES: '…'` in the workflow: the value the end-to-end job seeds with. */
const WORKFLOW_SHAPES = /^\s*PROMO_CODE_SHAPES: '(.+)'$/m;

const TABLE = ['| #   | Code      |', '| --- | --------- |', '| 1   | `EAKWTMC` |', '| 2   | `FFKWTMC` |'].join('\n');

describe('codesIn', () => {
  it('reads each code written between backticks, in the order of the list', () => {
    expect(codesIn({ file: 'codes.md', text: TABLE }, SHAPES)).toEqual(['EAKWTMC', 'FFKWTMC']);
  });

  // The owner's lists explain the prefixes and the letters in backticks too:
  // only a run as long as a code of some shape is read as one.
  it('leaves the rest of the text alone', () => {
    const text = 'Codes start `EA` or `FF`, from `CDFHJKMNPRTVWX`, see `PROMO_CODES_DIR` and `/admin`.\n\n`THKWTMC`';

    expect(codesIn({ file: 'codes.md', text }, SHAPES)).toEqual(['THKWTMC']);
  });

  it('reads no code from a list that has none', () => {
    expect(codesIn({ file: 'codes.md', text: 'Nothing yet.' }, SHAPES)).toEqual([]);
  });

  // An O for a 0, or a prefix no discount has: better no seed than a code nobody can redeem.
  it.each(['`EAKWTMO`', '`XXKWTMC`', '`EAKWTM0`'])(
    'refuses %s, as long as a code and not one, and names the file',
    (text) => {
      expect(() => codesIn({ file: 'flat.md', text }, SHAPES)).toThrow(
        `${text.slice(1, -1)} in flat.md is not a promo code`
      );
    }
  );

  it('reads the codes of shapes of different lengths from one list', () => {
    const shapes = promoCodeShapesFrom(
      JSON.stringify([
        { prefix: 'FF', letters: LETTERS, length: 5, percent: 50 },
        { prefix: 'Q', letters: '2345679', length: 9, percent: 20 },
      ])
    );

    expect(codesIn({ file: 'codes.md', text: '`FFKWTMC` `Q234567923`' }, shapes)).toEqual(['FFKWTMC', 'Q234567923']);
  });
});

describe('promoCodeSeedsFrom', () => {
  const seedsOf = (text: string): ReturnType<typeof promoCodeSeedsFrom> =>
    promoCodeSeedsFrom([{ file: 'codes.md', text }], SHAPES, '2026-11-28');

  it('gives no seed for no list', () => {
    expect(promoCodeSeedsFrom([], SHAPES, '2026-11-28')).toEqual([]);
  });

  // A site that only serves sets neither the folder nor the shapes.
  it('gives no seed for no list and no shape', () => {
    expect(promoCodeSeedsFrom([], [], '2026-11-28')).toEqual([]);
  });

  // Without a shape no string in a list is a code. The seed runs all the
  // same (owner, 2026-11-30): the rest of the site is seeded, and no code.
  it('gives no seed for lists when no shape is set', () => {
    expect(promoCodeSeedsFrom([{ file: 'codes.md', text: '`FFKWTMC`' }], [], '2026-11-28')).toEqual([]);
  });

  it('gives a code the ladder of its shape', () => {
    expect(seedsOf('`EAKWTMC`').map(({ ladder }) => ladder)).toEqual([TIERED_LADDER]);
  });

  it.each([
    ['FF', 50],
    ['TH', 33],
    ['TW', 20],
    ['FT', 15],
  ])('gives a %s code one step at %i%%', (prefix, percent) => {
    expect(seedsOf(`\`${prefix}KWTMC\``).map(({ ladder }) => ladder)).toEqual([[{ redemptions: 1, percent }]]);
  });

  // Decision: no code is offered until the owner flags one; every code starts switched on.
  it('starts every code switched on and none offered', () => {
    expect(seedsOf(TABLE).map(({ code, active, offered }) => [code, active, offered])).toEqual([
      ['EAKWTMC', true, false],
      ['FFKWTMC', true, false],
    ]);
  });

  // The note is what the admin and `pnpm list:promo-codes` show of where a code came from.
  it('notes the day it was seeded and the list it is in', () => {
    const seeds = promoCodeSeedsFrom(
      [
        { file: 'tiered.md', text: '`EAKWTMC`' },
        { file: 'flat.md', text: '`FFKWTMC`' },
      ],
      SHAPES,
      '2026-11-28'
    );

    expect(seeds.map(({ note }) => note)).toEqual([
      'Seeded 2026-11-28. Listed in tiered.md.',
      'Seeded 2026-11-28. Listed in flat.md.',
    ]);
  });

  it('seeds a code once when two lists name it, under the first', () => {
    const seeds = promoCodeSeedsFrom(
      [
        { file: 'a.md', text: '`FFKWTMC`' },
        { file: 'b.md', text: '`FFKWTMC` `THKWTMC`' },
      ],
      SHAPES,
      '2026-11-28'
    );

    expect(seeds.map(({ code, note }) => [code, note])).toEqual([
      ['FFKWTMC', 'Seeded 2026-11-28. Listed in a.md.'],
      ['THKWTMC', 'Seeded 2026-11-28. Listed in b.md.'],
    ]);
  });
});

// A seed that quietly made no code would look like one that had none to
// make, so the lists left unread are said, by name.
describe('unreadListsWarning', () => {
  const LISTS = [
    { file: 'tiered.md', text: '`EAKWTMC`' },
    { file: 'flat.md', text: '`FFKWTMC`' },
  ];

  it('names the variable and every list left unread when no shape is set', () => {
    expect(unreadListsWarning(LISTS, [])).toBe(
      'PROMO_CODE_SHAPES names no shape, so no promo code was read from tiered.md, flat.md'
    );
  });

  it('says nothing when a shape is set', () => {
    expect(unreadListsWarning(LISTS, SHAPES)).toBeUndefined();
  });

  // A site that only serves sets neither the folder nor the shapes.
  it('says nothing when there is no list to read', () => {
    expect(unreadListsWarning([], [])).toBeUndefined();
  });
});

// A code that works on the site is a secret, and this repository is public:
// the lists live in a folder outside it (`PROMO_CODES_DIR`), and so do the
// shapes of the codes a site gives out (`PROMO_CODE_SHAPES`).
// Literal paths from the repository root, where Vitest runs: the fs lint rule refuses a built one.
describe('the repository', () => {
  it('writes no code into the seed', () => {
    const sources = [
      readFileSync('src/seed/promo-codes.ts', 'utf8'),
      readFileSync('src/seed/promo-code-shapes.ts', 'utf8'),
    ];

    expect(sources.filter((source) => /[A-Z]{2}[CDFHJKMNPRTVWX]{5}/.test(source))).toEqual([]);
  });

  // `e2e/audit-form.spec.ts` redeems the tiered one and `e2e/invoice.spec.ts` a 50% one.
  // Read by the shapes the workflow itself sets, so a slip in either file fails here and not in the e2e job.
  it('gives the end-to-end run one made-up code of each kind, and the shapes to read them by', () => {
    const text = readFileSync('e2e/promo-codes/codes.md', 'utf8');
    const [, raw] = WORKFLOW_SHAPES.exec(readFileSync('.github/workflows/ci.yml', 'utf8')) ?? [];
    const seeds = promoCodeSeedsFrom([{ file: 'codes.md', text }], promoCodeShapesFrom(raw), '2026-11-28');

    expect(seeds.map(({ code, ladder }) => [code, ladder.map(({ percent }) => percent)])).toEqual([
      ['EAKWTMC', [33, 20, 15]],
      ['FFKWTMC', [50]],
      ['THKWTMC', [33]],
      ['TWKWTMC', [20]],
      ['FTKWTMC', [15]],
    ]);
  });
});
