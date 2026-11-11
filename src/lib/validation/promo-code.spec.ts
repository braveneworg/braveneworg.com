import { z } from 'zod';

import { promoCodeField, promoCodeInputSchema } from './promo-code';

describe('zod configuration', () => {
  it('parses without eval, so the strict CSP is never tripped', () => {
    expect(z.config().jitless).toBe(true);
  });
});

describe('promoCodeField', () => {
  it.each([
    ['FFKWTMC', 'FFKWTMC'],
    ['ff kwt mc', 'FFKWTMC'],
    [' ff-kwt-mc ', 'FFKWTMC'],
  ])('reads %j as %j', (input, code) => {
    expect(promoCodeField.safeParse(input).data).toBe(code);
  });

  it.each(['', '   ', undefined])('treats %j as no code', (input) => {
    expect(promoCodeField.safeParse(input)).toEqual({ success: true, data: undefined });
  });

  it('refuses a string of the wrong shape, in the words the form shows', () => {
    expect(promoCodeField.safeParse('FREE50').error?.issues[0]?.message).toBe('That code is not valid.');
  });

  it('refuses an overlong string before reading it', () => {
    expect(promoCodeField.safeParse('F'.repeat(41)).success).toBe(false);
  });
});

describe('promoCodeInputSchema', () => {
  it('accepts a short string, however it is spelled', () => {
    expect(promoCodeInputSchema.safeParse('ff kwt mc').success).toBe(true);
  });

  it.each([
    ['not a string', 7],
    ['overlong', 'F'.repeat(41)],
  ])('refuses %s', (_reason, input) => {
    expect(promoCodeInputSchema.safeParse(input).success).toBe(false);
  });
});
