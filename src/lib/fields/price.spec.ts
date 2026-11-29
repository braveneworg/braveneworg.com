/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { NumberFieldSingleValidation } from 'payload';

import { priceField, validatePrice } from './price';

type ValidateOptions = Parameters<NumberFieldSingleValidation>[1];

const check = (value: number | null | undefined): string | true | Promise<string | true> =>
  validatePrice(value, {} as ValidateOptions);

const AUDIT = {
  name: 'auditPrice',
  label: 'Website audit',
  planPrice: 250,
  description: 'What Stripe charges.',
} as const;

describe('priceField', () => {
  it('is a required number, labelled for the admin', () => {
    expect(priceField(AUDIT)).toMatchObject({
      name: 'auditPrice',
      label: 'Website audit',
      type: 'number',
      required: true,
      validate: validatePrice,
    });
  });

  // The site and the charge keep working before the owner has saved a price.
  it('holds the business plan’s price until the owner changes it', () => {
    expect(priceField(AUDIT)).toHaveProperty('defaultValue', 250);
  });

  it('tells the owner which token shows the price in copy', () => {
    expect(priceField(AUDIT).admin?.description).toBe(
      'What Stripe charges. US dollars, no symbol or commas. Write {{auditPrice}} in any copy to show it.'
    );
  });
});

describe('validatePrice', () => {
  it('accepts a whole number of dollars', () => {
    expect(check(250)).toBe(true);
  });

  it.each([
    ['nothing', undefined],
    ['an empty field', null],
    ['zero', 0],
    ['a negative amount', -5],
    ['cents', 249.5],
    ['something that is not a number', Number.NaN],
  ])('refuses %s', (_, value) => {
    expect(check(value)).toBe('Enter a whole number of dollars, 1 or more.');
  });
});
