/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Field, GlobalConfig } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';
import { validateWebsite } from '@/lib/fields/link';
import { validatePrice } from '@/lib/fields/price';
import { PLAN_PRICES, PRICE_FIELDS } from '@/lib/price-tokens';

import { Footer } from './Footer';
import { Header } from './Header';
import { Pricing } from './Pricing';
import { SiteSettings } from './SiteSettings';

const namesOf = (fields: Field[]): string[] => fields.map((field) => ('name' in field ? field.name : ''));

describe.each<[string, GlobalConfig]>([
  ['site-settings', SiteSettings],
  ['header', Header],
  ['footer', Footer],
  ['pricing', Pricing],
])('%s global', (slug, global) => {
  it('has the expected slug', () => {
    expect(global.slug).toBe(slug);
  });

  it('is public to read and admin-only to change', () => {
    expect(global.access).toEqual({ read: anyone, update: authenticated });
  });

  it('revalidates its tag after a change', () => {
    expect(global.hooks?.afterChange?.length).toBe(1);
  });
});

describe('global fields', () => {
  it('site settings hold the business details used on every page', () => {
    expect(namesOf(SiteSettings.fields)).toEqual([
      'businessName',
      'ownerName',
      'description',
      'phone',
      'email',
      'locality',
      'region',
      'mapsUrl',
      'profiles',
    ]);
  });

  // An invoice is from the business and names the owner as the person to contact. Not required, so the
  // setting can be saved before it is filled in; sending a document asks for it.
  it('site settings take the owner’s own name, for invoices and estimates', () => {
    const ownerName = SiteSettings.fields.find((field) => 'name' in field && field.name === 'ownerName');

    expect(ownerName).toMatchObject({ type: 'text', label: 'Your name' });
  });

  // "Found in Google Maps" and every mention of the town link to the map.
  it('site settings take the Google Maps address as a full https URL', () => {
    const mapsUrl = SiteSettings.fields.find((field) => 'name' in field && field.name === 'mapsUrl');

    expect(mapsUrl).toMatchObject({ type: 'text', validate: validateWebsite });
  });

  it('the header holds the nav and the call to action', () => {
    expect(namesOf(Header.fields)).toEqual(['navItems', 'cta']);
  });

  it('the footer holds links, outside links, the legal line and the contact note', () => {
    expect(namesOf(Footer.fields)).toEqual(['links', 'externalLinks', 'legal', 'contactNote']);
  });

  it('pricing holds the audit, package and Care Plan prices, then the add-ons', () => {
    expect(namesOf(Pricing.fields)).toEqual([...PRICE_FIELDS, 'addOns']);
  });

  it('every price setting is a whole number of dollars that starts at the business plan’s price', () => {
    expect(Pricing.fields.filter((field) => field.type === 'number')).toMatchObject(
      Object.entries(PLAN_PRICES).map(([name, defaultValue]) => ({
        name,
        required: true,
        defaultValue,
        validate: validatePrice,
      }))
    );
  });
});
