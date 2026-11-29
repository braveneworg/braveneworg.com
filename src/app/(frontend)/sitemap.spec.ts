/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { exampleCaseStudies, exampleServices, exampleTowns } from '@/components/blocks/example-docs';
import { examplePosts } from '@/components/blog/example-posts';
import { CaseStudiesRepository } from '@/lib/repositories/CaseStudiesRepository';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { PostsRepository } from '@/lib/repositories/PostsRepository';
import { ServicesRepository } from '@/lib/repositories/ServicesRepository';
import { TownsRepository } from '@/lib/repositories/TownsRepository';
import type { Page } from '@/payload-types';

import sitemap from './sitemap';

vi.mock('@/lib/repositories/PagesRepository', () => ({ PagesRepository: { list: vi.fn() } }));
vi.mock('@/lib/repositories/ServicesRepository', () => ({ ServicesRepository: { list: vi.fn() } }));
vi.mock('@/lib/repositories/CaseStudiesRepository', () => ({ CaseStudiesRepository: { list: vi.fn() } }));
vi.mock('@/lib/repositories/TownsRepository', () => ({ TownsRepository: { list: vi.fn() } }));
vi.mock('@/lib/repositories/PostsRepository', () => ({ PostsRepository: { list: vi.fn() } }));

/** A `pages` document as the list returns it, last changed on the day its slug's length names. */
const pageDoc = (slug: string): Page => ({
  id: slug,
  slug,
  title: slug,
  layout: [],
  createdAt: '',
  updatedAt: `2026-11-${String(slug.length).padStart(2, '0')}T10:00:00.000Z`,
});

const lastModifiedOf = async (path: string): Promise<unknown> =>
  (await sitemap()).find(({ url }) => url === `https://braveneworg.test${path}`)?.lastModified;

describe('sitemap', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');
    vi.mocked(PagesRepository.list).mockResolvedValue(
      ['home', 'services', 'about', 'audit', 'contact', 'work', 'privacy', 'quote'].map(pageDoc)
    );
    vi.mocked(ServicesRepository.list).mockResolvedValue([{ ...exampleServices[0], updatedAt: '' } as never]);
    vi.mocked(CaseStudiesRepository.list).mockResolvedValue(exampleCaseStudies);
    vi.mocked(TownsRepository.list).mockResolvedValue(exampleTowns.slice(0, 1));
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts.slice(0, 1));
  });

  it('lists every public route once, with absolute URLs', async () => {
    expect((await sitemap()).map(({ url }) => url)).toEqual([
      'https://braveneworg.test/',
      'https://braveneworg.test/services',
      'https://braveneworg.test/work',
      'https://braveneworg.test/audit',
      'https://braveneworg.test/quote',
      'https://braveneworg.test/contact',
      'https://braveneworg.test/blog',
      'https://braveneworg.test/about',
      'https://braveneworg.test/privacy',
      'https://braveneworg.test/services/website-audit',
      'https://braveneworg.test/work/north-carolina-pro-services',
      'https://braveneworg.test/work/mkelley33',
      'https://braveneworg.test/work/fake-four-inc',
      'https://braveneworg.test/web-design/wake-forest',
      'https://braveneworg.test/blog/why-your-site-loses-customers-on-a-phone',
    ]);
  });

  it('dates documents by their last update', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue([
      { ...examplePosts[0], updatedAt: '2026-11-06T10:00:00.000Z' } as never,
    ]);

    const entry = (await sitemap()).find(({ url }) => url.endsWith('/blog/why-your-site-loses-customers-on-a-phone'));

    expect(entry?.lastModified).toBe('2026-11-06T10:00:00.000Z');
  });

  // A route with code of its own is still a `pages` document, and is dated by it.
  it('dates the home page by its document', async () => {
    expect(await lastModifiedOf('/')).toBe('2026-11-04T10:00:00.000Z');
  });

  it('dates a dedicated route by its document', async () => {
    expect(await lastModifiedOf('/services')).toBe('2026-11-08T10:00:00.000Z');
  });

  it('dates any other CMS page by its document', async () => {
    expect(await lastModifiedOf('/privacy')).toBe('2026-11-07T10:00:00.000Z');
  });

  // The list of posts has no document: it changes when its newest post does.
  it('dates the blog by its most recently changed post', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue([
      { ...examplePosts[0], updatedAt: '2026-11-06T10:00:00.000Z' } as never,
      { ...examplePosts[0], slug: 'newer', updatedAt: '2026-11-09T10:00:00.000Z' } as never,
    ]);

    expect(await lastModifiedOf('/blog')).toBe('2026-11-09T10:00:00.000Z');
  });

  it('leaves the blog undated while it has no posts', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue([]);

    expect((await sitemap()).find(({ url }) => url.endsWith('/blog'))).not.toHaveProperty('lastModified');
  });

  it('leaves the date out when a document has none', async () => {
    const entry = (await sitemap()).find(({ url }) => url.endsWith('/services/website-audit'));

    expect(entry).not.toHaveProperty('lastModified');
  });
});
