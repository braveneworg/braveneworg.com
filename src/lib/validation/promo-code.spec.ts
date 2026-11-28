/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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

  it.each(['FREE', 'FREE50!', 'F'.repeat(33)])(
    'refuses %j, which could never be a code, in the words the form shows',
    (input) => {
      expect(promoCodeField.safeParse(input).error?.issues[0]?.message).toBe('That code is not valid.');
    }
  );

  // The browser knows a code's outline and no more, so the shape of the
  // owner's codes is in no bundle: whether a code exists is the server's to say.
  it('leaves a string with the outline of a code to the server', () => {
    expect(promoCodeField.safeParse('FREE50').data).toBe('FREE50');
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
