/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Field } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';

import { Services } from './Services';

const fieldNamed = (name: string): Field | undefined =>
  Services.fields.find((field) => 'name' in field && field.name === name);

describe('Services collection', () => {
  it('is public to read and admin-only to change', () => {
    expect(Services.access).toEqual({
      read: anyone,
      create: authenticated,
      update: authenticated,
      delete: authenticated,
    });
  });

  it('requires a displayed price and a timeline', () => {
    expect([fieldNamed('price'), fieldNamed('timeline')]).toMatchObject([
      { type: 'text', required: true },
      { type: 'text', required: true },
    ]);
  });

  // The number search engines are told is read from the displayed price, so
  // there is no second price to keep in step with it.
  it('holds no starting price of its own', () => {
    expect(fieldNamed('startingPrice')).toBeUndefined();
  });

  it('tells the owner to name a price setting by its token', () => {
    expect(fieldNamed('price')).toMatchObject({
      admin: {
        description:
          'Shown as written. Name a price from Pricing by its token so it follows the setting, e.g. "from {{launchSitePrice}}".',
      },
    });
  });

  it('lists what is included and any priced tiers', () => {
    expect([fieldNamed('included')?.type, fieldNamed('tiers')?.type]).toEqual(['array', 'array']);
  });

  // The design tags one package "Most chosen". The plan does not say which,
  // so the tag is a field the owner fills in once it is true.
  it('offers an optional highlight tag', () => {
    expect(fieldNamed('highlight')).toMatchObject({ type: 'text' });
  });

  it('never requires the highlight tag', () => {
    expect(fieldNamed('highlight')).not.toHaveProperty('required', true);
  });

  // The design draws each package with a glyph instead of a number.
  it('offers an optional icon from the site set', () => {
    expect(fieldNamed('icon')).toMatchObject({ type: 'select', required: false });
  });

  it('sorts by its order field', () => {
    expect(Services.defaultSort).toBe('order');
  });

  it('revalidates on change and delete', () => {
    expect([Services.hooks?.afterChange?.length, Services.hooks?.afterDelete?.length]).toEqual([1, 1]);
  });
});
