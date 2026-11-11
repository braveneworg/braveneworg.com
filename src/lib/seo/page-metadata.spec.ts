import type { Page } from '@/payload-types';

import { pageMetadata } from './page-metadata';

const page = (overrides: Partial<Page>): Page => ({
  id: 'p1',
  title: 'Privacy',
  slug: 'privacy',
  layout: [{ blockType: 'hero', heading: 'Privacy', subheading: 'How this site handles your information.' }],
  updatedAt: '',
  createdAt: '',
  ...overrides,
});

describe('pageMetadata', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');
  });

  it('titles a CMS page by its title, described by its hero subheading', () => {
    expect(pageMetadata(page({}))).toMatchObject({
      title: 'Privacy',
      description: 'How this site handles your information.',
      alternates: { canonical: 'https://braveneworg.test/privacy' },
    });
  });

  it('titles the home page with the business name alone, at the site root', () => {
    expect(pageMetadata(page({ slug: 'home', title: 'Home' }))).toMatchObject({
      title: { absolute: 'Brave New Org, LLC' },
      alternates: { canonical: 'https://braveneworg.test/' },
    });
  });

  it('prefers the SEO fields the editor filled in', () => {
    expect(pageMetadata(page({ meta: { title: 'Privacy policy', description: 'What we collect.' } }))).toMatchObject({
      title: 'Privacy policy',
      description: 'What we collect.',
    });
  });

  it('has no description when the layout has no hero subheading', () => {
    expect(pageMetadata(page({ layout: [{ blockType: 'hero', heading: 'Privacy' }] })).description).toBeUndefined();
  });
});
