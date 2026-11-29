/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ResolvingMetadata } from 'next';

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

// The site card as the root layout's segment resolves it from `opengraph-image.png`.
const SITE_CARD = [{ url: 'https://braveneworg.test/opengraph-image.png', width: 1200, height: 630 }];
const PARENT = Promise.resolve({ openGraph: { images: SITE_CARD } }) as unknown as ResolvingMetadata;

describe('pageMetadata', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');
  });

  it('titles a CMS page by its title, described by its hero subheading', async () => {
    expect(await pageMetadata(page({}), PARENT)).toMatchObject({
      title: 'Privacy',
      description: 'How this site handles your information.',
      alternates: { canonical: 'https://braveneworg.test/privacy' },
    });
  });

  it('titles the home page with the business name and what it does, at the site root', async () => {
    expect(await pageMetadata(page({ slug: 'home', title: 'Home' }), PARENT)).toMatchObject({
      title: { absolute: 'Brave New Org, LLC | Web design in the Triangle, NC' },
      alternates: { canonical: 'https://braveneworg.test/' },
    });
  });

  it('prefers the SEO fields the editor filled in', async () => {
    expect(
      await pageMetadata(page({ meta: { title: 'Privacy policy', description: 'What we collect.' } }), PARENT)
    ).toMatchObject({
      title: 'Privacy policy',
      description: 'What we collect.',
    });
  });

  it('has no description when the layout has no hero subheading', async () => {
    const { description } = await pageMetadata(page({ layout: [{ blockType: 'hero', heading: 'Privacy' }] }), PARENT);

    expect(description).toBeUndefined();
  });

  // No CMS page has an `opengraph-image` of its own, so each shows the site's.
  it('shows the site card', async () => {
    expect((await pageMetadata(page({}), PARENT)).openGraph).toMatchObject({ images: SITE_CARD });
  });
});
