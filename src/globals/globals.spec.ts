import type { Field, GlobalConfig } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';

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
      'description',
      'phone',
      'email',
      'locality',
      'region',
    ]);
  });

  it('the header holds the nav and the call to action', () => {
    expect(namesOf(Header.fields)).toEqual(['navItems', 'cta']);
  });

  it('the footer holds links, outside links and the legal line', () => {
    expect(namesOf(Footer.fields)).toEqual(['links', 'externalLinks', 'legal']);
  });

  it('pricing holds the add-ons', () => {
    expect(namesOf(Pricing.fields)).toEqual(['addOns']);
  });
});
