import {
  discountedAmount,
  isPromoCode,
  normalisePromoCode,
  percentAfter,
  PROMO_CODE_LENGTH,
  PROMO_CODE_LETTERS,
  PROMO_CODE_PREFIXES,
  stepOf,
  storedPromo,
  tieredLadder,
} from './promo-code';

describe('PROMO_CODE_LETTERS', () => {
  // Decision: five letters from the consonants that look like nothing else, so
  // a code survives a phone screen and a voice call. No vowels, no B/G/I/L/O/Q/S/U/Y/Z.
  it('is the fourteen unambiguous consonants', () => {
    expect(PROMO_CODE_LETTERS).toBe('CDFHJKMNPRTVWX');
  });
});

describe('PROMO_CODE_PREFIXES', () => {
  // Decision: the first two unambiguous letters of the discount. FT exists
  // because "fifteen" and "fifty" both start FF.
  it('names the five kinds of code', () => {
    expect(PROMO_CODE_PREFIXES).toEqual({ EA: 'tiered', FF: 50, TH: 33, TW: 20, FT: 15 });
  });
});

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

describe('isPromoCode', () => {
  it('accepts seven letters: a known prefix and five code letters', () => {
    expect(isPromoCode('FFKWTMC')).toBe(true);
  });

  it.each(['EAKWTMC', 'THKWTMC', 'TWKWTMC', 'FTKWTMC'])('accepts the %s prefix', (code) => {
    expect(isPromoCode(code)).toBe(true);
  });

  it.each([
    ['too short', 'FFKWTM'],
    ['too long', 'FFKWTMCX'],
    ['an unknown prefix', 'ABKWTMC'],
    ['a vowel', 'FFKWTMA'],
    ['a lookalike letter', 'FFKWTM0'],
    ['lowercase', 'ffkwtmc'],
    ['a hyphen', 'FF-KWTM'],
    ['nothing', ''],
  ])('refuses %s', (_reason, code) => {
    expect(isPromoCode(code)).toBe(false);
  });

  it('is seven letters long', () => {
    expect(PROMO_CODE_LENGTH).toBe(7);
  });
});

describe('tieredLadder', () => {
  // Decision: three at 33%, three at 20%, three at 15%, then 15% for good.
  it('is the early-bird ladder', () => {
    expect(tieredLadder()).toEqual([
      { redemptions: 3, percent: 33 },
      { redemptions: 3, percent: 20 },
      { redemptions: 3, percent: 15 },
    ]);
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
