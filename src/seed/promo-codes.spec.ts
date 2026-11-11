import { readFileSync } from 'node:fs';

import { isPromoCode, tieredLadder } from '@/lib/promo-code';

import { FLAT_CODES, PROMO_CODE_DOCS, promoCodeSeeds, TIERED_CODES } from './promo-codes';

// Literal paths from the repository root, where Vitest runs: the fs lint rule refuses a built one.
const DOCS = {
  tiered: readFileSync('docs/promo-codes-tiered.md', 'utf8'),
  flat: readFileSync('docs/promo-codes-flat.md', 'utf8'),
};
const codesIn = (doc: string): string[] => [...doc.matchAll(/`([A-Z]{7})`/g)].map(([, code]) => code ?? '');
const byPrefix = (prefix: string): string[] =>
  promoCodeSeeds.map(({ code }) => code).filter((code) => code.startsWith(prefix));

describe('promoCodeSeeds', () => {
  it('is fifty codes: ten tiered and ten per flat discount', () => {
    expect(['EA', 'FF', 'TH', 'TW', 'FT'].map((prefix) => byPrefix(prefix).length)).toEqual([10, 10, 10, 10, 10]);
  });

  it('is fifty different codes of the right shape', () => {
    const codes = promoCodeSeeds.map(({ code }) => code);

    expect({ unique: new Set(codes).size, shaped: codes.every(isPromoCode) }).toEqual({ unique: 50, shaped: true });
  });

  it('gives every EA code the tiered ladder', () => {
    expect(promoCodeSeeds.filter(({ code }) => code.startsWith('EA')).map(({ ladder }) => ladder)).toEqual(
      Array.from({ length: 10 }, () => tieredLadder())
    );
  });

  it.each([
    ['FF', 50],
    ['TH', 33],
    ['TW', 20],
    ['FT', 15],
  ])('gives every %s code one step at %i%%', (prefix, percent) => {
    expect(promoCodeSeeds.filter(({ code }) => code.startsWith(prefix)).map(({ ladder }) => ladder)).toEqual(
      Array.from({ length: 10 }, () => [{ redemptions: 1, percent }])
    );
  });

  // Decision: no code is offered until the owner flags one; every code starts switched on.
  it('starts every code switched on and none offered', () => {
    expect(promoCodeSeeds.map(({ active, offered }) => [active, offered])).toEqual(
      Array.from({ length: 50 }, () => [true, false])
    );
  });
});

// The owner reads the codes from the docs, so the docs and the seed must agree.
describe('the promo code docs', () => {
  it('are the two files the seed names', () => {
    expect(PROMO_CODE_DOCS).toEqual({ tiered: 'docs/promo-codes-tiered.md', flat: 'docs/promo-codes-flat.md' });
  });

  it('list exactly the tiered codes', () => {
    expect(codesIn(DOCS.tiered)).toEqual([...TIERED_CODES]);
  });

  it('list exactly the flat codes, by discount', () => {
    expect(codesIn(DOCS.flat)).toEqual(FLAT_CODES.flatMap(({ codes }) => [...codes]));
  });
});
