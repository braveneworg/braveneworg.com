import { readFileSync } from 'node:fs';

import { tieredLadder } from '@/lib/promo-code';

import { codesIn, promoCodeSeedsFrom } from './promo-codes';

const TABLE = ['| #   | Code      |', '| --- | --------- |', '| 1   | `EAKWTMC` |', '| 2   | `FFKWTMC` |'].join('\n');

describe('codesIn', () => {
  it('reads each code written between backticks, in the order of the list', () => {
    expect(codesIn({ file: 'codes.md', text: TABLE })).toEqual(['EAKWTMC', 'FFKWTMC']);
  });

  // The owner's lists explain the prefixes and the letters in backticks too.
  it('leaves the rest of the text alone', () => {
    const text = 'Codes start `EA` or `FF`, from `C D F H J K M N P R T V W X`, in `/admin`.\n\n`THKWTMC`';

    expect(codesIn({ file: 'codes.md', text })).toEqual(['THKWTMC']);
  });

  it('reads no code from a list that has none', () => {
    expect(codesIn({ file: 'codes.md', text: 'Nothing yet.' })).toEqual([]);
  });

  // An O for a 0, or a prefix no discount has: better no seed than a code nobody can redeem.
  it.each(['`EAKWTMO`', '`XXKWTMC`'])('refuses %s, seven capitals that are no code, and names the file', (text) => {
    expect(() => codesIn({ file: 'flat.md', text })).toThrow(`${text.slice(1, -1)} in flat.md is not a promo code`);
  });
});

describe('promoCodeSeedsFrom', () => {
  const seedsOf = (text: string): ReturnType<typeof promoCodeSeedsFrom> =>
    promoCodeSeedsFrom([{ file: 'codes.md', text }], '2026-11-28');

  it('gives no seed for no list', () => {
    expect(promoCodeSeedsFrom([], '2026-11-28')).toEqual([]);
  });

  it('gives an EA code the tiered ladder', () => {
    expect(seedsOf('`EAKWTMC`').map(({ ladder }) => ladder)).toEqual([tieredLadder()]);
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
      '2026-11-28'
    );

    expect(seeds.map(({ code, note }) => [code, note])).toEqual([
      ['FFKWTMC', 'Seeded 2026-11-28. Listed in a.md.'],
      ['THKWTMC', 'Seeded 2026-11-28. Listed in b.md.'],
    ]);
  });
});

// A code that works on the site is a secret, and this repository is public:
// the lists live in a folder outside it (`PROMO_CODES_DIR`).
// Literal paths from the repository root, where Vitest runs: the fs lint rule refuses a built one.
describe('the repository', () => {
  it('writes no code into the seed', () => {
    expect(readFileSync('src/seed/promo-codes.ts', 'utf8')).not.toMatch(/(EA|FF|TH|TW|FT)[CDFHJKMNPRTVWX]{5}/);
  });

  // `e2e/audit-form.spec.ts` redeems the tiered one and `e2e/invoice.spec.ts` a 50% one.
  it('gives the end-to-end run one made-up code of each kind', () => {
    const text = readFileSync('e2e/promo-codes/codes.md', 'utf8');

    expect(codesIn({ file: 'codes.md', text })).toEqual(['EAKWTMC', 'FFKWTMC', 'THKWTMC', 'TWKWTMC', 'FTKWTMC']);
  });
});
