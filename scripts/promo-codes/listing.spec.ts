/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Payload } from 'payload';

import { findAvailablePromoCodes, formatPromoCodeListing, type ListedPromoCode } from './listing';

/** Just enough of the Local API for the listing: one `find`, answering with the given codes. */
const fakePayload = (docs: ListedPromoCode[]): { payload: Payload; find: ReturnType<typeof vi.fn> } => {
  const find = vi.fn(async () => ({ docs }));

  return { payload: { find } as unknown as Payload, find };
};

const tiered: ListedPromoCode = {
  code: 'EAKWTMC',
  standing: '4 redemptions, step 2 of 3: 20% off next',
  offered: true,
  note: 'Handed out at the chamber breakfast.',
};

const flat: ListedPromoCode = { code: 'FFKWTMC', standing: '0 redemptions: 50% off next', offered: false, note: null };

describe('findAvailablePromoCodes', () => {
  it('reads every code that is switched on, in code order', async () => {
    const { payload, find } = fakePayload([tiered, flat]);

    await findAvailablePromoCodes(payload);

    expect(find).toHaveBeenCalledExactlyOnceWith({
      collection: 'promo-codes',
      where: { active: { equals: true } },
      sort: 'code',
      pagination: false,
      depth: 0,
      overrideAccess: true,
    });
  });

  it('keeps the standing the admin shows: the read does not skip its count', async () => {
    const { payload, find } = fakePayload([tiered]);

    await findAvailablePromoCodes(payload);

    expect(find.mock.calls[0]?.[0]).not.toHaveProperty('context');
  });

  it('returns the codes it read', async () => {
    const { payload } = fakePayload([tiered, flat]);

    await expect(findAvailablePromoCodes(payload)).resolves.toEqual([tiered, flat]);
  });
});

describe('formatPromoCodeListing', () => {
  it('lists each code with its standing, its offered flag and its note, in aligned columns', () => {
    expect(formatPromoCodeListing([tiered, flat])).toBe(
      [
        '2 available promo codes',
        '',
        'CODE     STANDING                                  OFFERED  NOTE',
        'EAKWTMC  4 redemptions, step 2 of 3: 20% off next  yes      Handed out at the chamber breakfast.',
        'FFKWTMC  0 redemptions: 50% off next',
      ].join('\n')
    );
  });

  it('counts one code in the singular', () => {
    expect(formatPromoCodeListing([flat]).split('\n')[0]).toBe('1 available promo code');
  });

  it('puts a note written on several lines on one', () => {
    const listing = formatPromoCodeListing([{ ...flat, note: 'Chamber breakfast,\n  table 4.\n' }]);

    expect(listing.split('\n').at(-1)).toBe(
      'FFKWTMC  0 redemptions: 50% off next           Chamber breakfast, table 4.'
    );
  });

  it('leaves no trailing space on any line', () => {
    const lines = formatPromoCodeListing([tiered, flat, { code: 'TWKWTMC' }]).split('\n');

    expect(lines.filter((line) => line !== line.trimEnd())).toEqual([]);
  });

  it('says so when no code is switched on', () => {
    expect(formatPromoCodeListing([])).toBe('No available promo codes. Switch one on in /admin → Promo codes.');
  });
});
