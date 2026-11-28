/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import {
  discountedAmount,
  looksLikePromoCode,
  normalisePromoCode,
  percentAfter,
  PROMO_CODE_MAX_LENGTH,
  PROMO_CODE_MIN_LENGTH,
  stepOf,
  storedPromo,
} from './promo-code';

/** A three-step ladder for the tests below: three at 33%, three at 20%, three at 15%. */
const tieredLadder = (): { redemptions: number; percent: number }[] => [
  { redemptions: 3, percent: 33 },
  { redemptions: 3, percent: 20 },
  { redemptions: 3, percent: 15 },
];

describe('normalisePromoCode', () => {
  it.each([
    ['ffkwtmc', 'FFKWTMC'],
    ['  FF KWT MC ', 'FFKWTMC'],
    ['ff-kwt-mc', 'FFKWTMC'],
    ['FF–KWTMC', 'FFKWTMC'],
    ['ff0kwtmc', 'FF0KWTMC'],
    ['', ''],
  ])('reads %j as %j', (input, code) => {
    expect(normalisePromoCode(input)).toBe(code);
  });
});

// Decision (2026-11-28): the repository is public, so the site knows no more
// of a code than its outline. Which prefixes and letters make a code, and
// what each gives, are the owner's, set where they seed (`PROMO_CODE_SHAPES`).
describe('looksLikePromoCode', () => {
  it.each([
    ['capitals', 'FFKWTMC'],
    ['capitals and digits', 'AB12CD34'],
    ['the shortest a code may be', 'A'.repeat(6)],
    ['the longest a code may be', 'A'.repeat(32)],
  ])('accepts %s', (_reason, code) => {
    expect(looksLikePromoCode(code)).toBe(true);
  });

  it.each([
    ['too short', 'FFKWT'],
    ['too long', 'A'.repeat(33)],
    ['lowercase', 'ffkwtmc'],
    ['a hyphen', 'FF-KWTM'],
    ['a space', 'FF KWTM'],
    ['punctuation', 'FFKWTM!'],
    ['a letter with an accent', 'FFKWTMÉ'],
    ['nothing', ''],
  ])('refuses %s', (_reason, code) => {
    expect(looksLikePromoCode(code)).toBe(false);
  });

  it('takes a code of six to 32 characters', () => {
    expect([PROMO_CODE_MIN_LENGTH, PROMO_CODE_MAX_LENGTH]).toEqual([6, 32]);
  });
});

describe('percentAfter', () => {
  const ladder = tieredLadder();

  it.each([
    [0, 33],
    [2, 33],
    [3, 20],
    [5, 20],
    [6, 15],
    [8, 15],
  ])('after %i redemptions the next one gets %i%%', (redemptions, percent) => {
    expect(percentAfter(ladder, redemptions)).toBe(percent);
  });

  // Decision: a code never runs out; past its ladder it stays at its last step.
  it('stays at the last step once the ladder is used up', () => {
    expect(percentAfter(ladder, 1000)).toBe(15);
  });

  it('treats a flat code as a one-step ladder', () => {
    expect(percentAfter([{ redemptions: 1, percent: 50 }], 7)).toBe(50);
  });

  it('refuses an empty ladder, since there is no percent to give', () => {
    expect(() => percentAfter([], 0)).toThrow('A promo code needs at least one step');
  });
});

describe('stepOf', () => {
  it('counts a single step as the first', () => {
    expect(stepOf([{ redemptions: 1, percent: 50 }], 7)).toBe(1);
  });

  it('names the step the next redemption lands on', () => {
    expect([0, 3, 6, 9].map((redemptions) => stepOf(tieredLadder(), redemptions))).toEqual([1, 2, 3, 3]);
  });
});

describe('discountedAmount', () => {
  // Stripe takes `percent_off` from the line in cents and rounds to a cent; the
  // site's number has to match the receipt to the cent.
  it.each([
    [250, 33, 167.5],
    [250, 50, 125],
    [250, 20, 200],
    [250, 15, 212.5],
    [199, 33, 133.33],
    [250, 0, 250],
  ])('$%i at %i%% off is $%s', (amount, percent, discounted) => {
    expect(discountedAmount(amount, percent)).toBe(discounted);
  });
});

describe('storedPromo', () => {
  it('names the code and the percent fixed on a request', () => {
    expect(storedPromo({ promo: { code: 'EAKWTMC', percent: 33 } })).toEqual({
      code: 'EAKWTMC',
      percent: 33,
    });
  });

  it.each([
    ['no group', {}],
    ['a null group', { promo: null }],
    ['an empty group', { promo: {} }],
    ['a code with no percent', { promo: { code: 'EAKWTMC', percent: 0 } }],
  ])('is undefined for a request with %s', (_reason, request) => {
    expect(storedPromo(request)).toBeUndefined();
  });
});
