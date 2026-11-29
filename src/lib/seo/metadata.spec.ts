/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ResolvingMetadata } from 'next';

import type { Media } from '@/payload-types';

import { absoluteUrl, buildMetadata, parentCard } from './metadata';

// The site card as a parent segment resolves it from `opengraph-image.png`.
const SITE_CARD = [{ url: 'https://braveneworg.test/opengraph-image.png', width: 1200, height: 630 }];

const parentWith = (openGraph: object | null): ResolvingMetadata =>
  Promise.resolve({ openGraph }) as unknown as ResolvingMetadata;

const IMAGE: Media = {
  id: 'm1',
  alt: 'The NCPS site on a phone',
  url: '/api/media/file/ncps.png',
  sizes: { og: { url: '/api/media/file/ncps-1200x630.png', width: 1200, height: 630 } },
  createdAt: '',
  updatedAt: '',
};

describe('absoluteUrl', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test/');
  });

  it('prefixes a path with the server URL, without doubling the slash', () => {
    expect(absoluteUrl('/services')).toBe('https://braveneworg.test/services');
  });

  it('gives the site root for /', () => {
    expect(absoluteUrl('/')).toBe('https://braveneworg.test/');
  });
});

describe('parentCard', () => {
  it('reads the card the segments above resolved', async () => {
    await expect(parentCard(parentWith({ images: SITE_CARD }))).resolves.toEqual(SITE_CARD);
  });

  it('has nothing to hand on when no segment above has a card', async () => {
    await expect(parentCard(parentWith(null))).resolves.toBeUndefined();
  });
});

describe('buildMetadata', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');
  });

  it('uses the plugin-seo title and description when the editor set them', () => {
    expect(
      buildMetadata({
        meta: { title: 'SEO title', description: 'SEO description' },
        title: 'Page title',
        description: 'Page description',
        path: '/services',
      })
    ).toMatchObject({ title: 'SEO title', description: 'SEO description' });
  });

  // An editor can type a description on two lines in the admin, and an excerpt has paragraphs. A search
  // result is one line, so the line break never reaches the tag.
  it('puts a description typed on more than one line on one', () => {
    const { description, openGraph } = buildMetadata({
      meta: { description: 'A legal checkbox.\nAn accessible website.' },
      title: 'Post',
      path: '/blog/post',
    });

    expect([description, openGraph?.description]).toEqual([
      'A legal checkbox. An accessible website.',
      'A legal checkbox. An accessible website.',
    ]);
  });

  it('does the same for the description a page falls back to', () => {
    expect(
      buildMetadata({ title: 'Post', description: ' First paragraph.\n\nSecond one. ', path: '/blog/post' }).description
    ).toBe('First paragraph. Second one.');
  });

  it('falls back to the page title and description', () => {
    expect(
      buildMetadata({
        meta: { title: '', description: null },
        title: 'Rebuild',
        description: 'Everything in Launch',
        path: '/x',
      })
    ).toMatchObject({ title: 'Rebuild', description: 'Everything in Launch' });
  });

  it('sets the canonical URL from NEXT_PUBLIC_SERVER_URL', () => {
    expect(buildMetadata({ title: 'Rebuild', path: '/services/rebuild' }).alternates).toEqual({
      canonical: 'https://braveneworg.test/services/rebuild',
    });
  });

  it('describes the page for social cards', () => {
    expect(
      buildMetadata({ title: 'Rebuild', description: 'Everything in Launch', path: '/services/rebuild' }).openGraph
    ).toEqual({
      title: 'Rebuild',
      description: 'Everything in Launch',
      url: 'https://braveneworg.test/services/rebuild',
      siteName: 'Brave New Org, LLC',
      type: 'website',
      locale: 'en_US',
    });
  });

  it("uses the meta image's og size for the social card", () => {
    expect(buildMetadata({ meta: { image: IMAGE }, title: 'Work', path: '/work' }).openGraph).toMatchObject({
      images: [{ url: '/api/media/file/ncps-1200x630.png', width: 1200, height: 630, alt: 'The NCPS site on a phone' }],
    });
  });

  it('falls back to the original upload when the og size is missing', () => {
    expect(
      buildMetadata({ meta: { image: { ...IMAGE, sizes: {} } }, title: 'Work', path: '/work' }).openGraph
    ).toMatchObject({ images: [{ url: '/api/media/file/ncps.png' }] });
  });

  it('uses the original upload as it is when it has no dimensions', () => {
    expect(
      buildMetadata({
        meta: { image: { ...IMAGE, sizes: undefined, url: null, width: null, height: null } },
        title: 'Work',
        path: '/work',
      }).openGraph
    ).toMatchObject({ images: [{ url: '', width: undefined, height: undefined }] });
  });

  // A page's `openGraph` replaces its parent's whole, card included, so a
  // page with no card of its own carries its parent's.
  it("carries the parent's card when the editor set no image", () => {
    expect(buildMetadata({ title: 'Work', path: '/work', card: SITE_CARD }).openGraph).toMatchObject({
      images: SITE_CARD,
    });
  });

  it("prefers the editor's image to the parent's card", () => {
    expect(
      buildMetadata({ meta: { image: IMAGE }, title: 'Work', path: '/work', card: SITE_CARD }).openGraph
    ).toMatchObject({ images: [{ url: '/api/media/file/ncps-1200x630.png' }] });
  });

  // Next adds a route's own `opengraph-image` only where `images` is absent.
  it('leaves the card out when the parent has none', () => {
    expect(buildMetadata({ title: 'Work', path: '/work', card: [] }).openGraph).not.toHaveProperty('images');
  });

  // `article:published_time` and `article:modified_time`, which a search engine dates the article by.
  it('dates an article by when it was published and last changed', () => {
    expect(
      buildMetadata({
        title: 'Post',
        path: '/blog/post',
        type: 'article',
        publishedTime: '2026-11-05T15:00:00.000Z',
        modifiedTime: '2026-11-06T10:00:00.000Z',
      }).openGraph
    ).toMatchObject({ publishedTime: '2026-11-05T15:00:00.000Z', modifiedTime: '2026-11-06T10:00:00.000Z' });
  });

  it('gives a page that is not an article no dates', () => {
    expect(buildMetadata({ title: 'Work', path: '/work' }).openGraph).not.toHaveProperty('publishedTime');
  });

  it('ignores a meta image the read did not populate', () => {
    expect(buildMetadata({ meta: { image: 'm1' }, title: 'Work', path: '/work' }).openGraph).not.toHaveProperty(
      'images'
    );
  });

  it('marks articles as articles', () => {
    expect(buildMetadata({ title: 'Post', path: '/blog/post', type: 'article' }).openGraph).toMatchObject({
      type: 'article',
    });
  });

  it('can set a title that skips the site-name template', () => {
    expect(buildMetadata({ title: { absolute: 'Brave New Org, LLC' }, path: '/' }).title).toEqual({
      absolute: 'Brave New Org, LLC',
    });
  });
});
