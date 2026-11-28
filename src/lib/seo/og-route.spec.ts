/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { renderOgImage } from './og-image';
import { OG_CONTENT_TYPE, ogImageRoute } from './og-route';

vi.mock('./og-image', () => ({ renderOgImage: vi.fn() }));

interface Doc {
  title: string;
}

const reader = { findBySlug: vi.fn<(slug: string) => Promise<Doc | null>>() };

const route = ogImageRoute(
  reader,
  ({ slug }: { slug: string }) => slug,
  (doc) => ({
    eyebrow: doc ? 'Case study' : 'Work',
    title: doc?.title,
  })
);

describe('ogImageRoute', () => {
  it('serves PNG cards', () => {
    expect(OG_CONTENT_TYPE).toBe('image/png');
  });

  it('reads the published document named by the route parameter', async () => {
    reader.findBySlug.mockResolvedValue({ title: 'North Carolina Pro Services' });

    await route({ params: Promise.resolve({ slug: 'north-carolina-pro-services' }) });

    expect(reader.findBySlug).toHaveBeenCalledWith('north-carolina-pro-services');
  });

  it('draws the card the route describes for the document', async () => {
    reader.findBySlug.mockResolvedValue({ title: 'North Carolina Pro Services' });

    await route({ params: Promise.resolve({ slug: 'north-carolina-pro-services' }) });

    expect(renderOgImage).toHaveBeenCalledWith('Case study', 'North Carolina Pro Services');
  });

  // A card is fetched by crawlers, never by a person who could be told about
  // a 404; a wrong slug gets the site's own card instead of an error.
  it('falls back to the site name, never a 404, when there is no such document', async () => {
    reader.findBySlug.mockResolvedValue(null);

    await route({ params: Promise.resolve({ slug: 'nope' }) });

    expect(renderOgImage).toHaveBeenCalledWith('Work', 'Brave New Org, LLC');
  });

  it('returns the rendered image', async () => {
    reader.findBySlug.mockResolvedValue(null);
    vi.mocked(renderOgImage).mockResolvedValue('image' as never);

    expect(await route({ params: Promise.resolve({ slug: 'nope' }) })).toBe('image');
  });
});
