/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { MetadataRoute } from 'next';

import { CaseStudiesRepository } from '@/lib/repositories/CaseStudiesRepository';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { PostsRepository } from '@/lib/repositories/PostsRepository';
import { ServicesRepository } from '@/lib/repositories/ServicesRepository';
import { TownsRepository } from '@/lib/repositories/TownsRepository';
import {
  caseStudyPath,
  DEDICATED_PAGE_SLUGS,
  HOME_SLUG,
  pagePath,
  postPath,
  servicePath,
  townPath,
} from '@/lib/routes';
import { absoluteUrl } from '@/lib/seo/metadata';

// The `pages` documents with a route of their own, in the order the sitemap
// lists them. `/` is the home page.
const DEDICATED_SLUGS = [HOME_SLUG, 'services', 'work', 'audit', 'quote', 'contact'];

// The list of posts: a route with no document behind it.
const BLOG_PATH = '/blog';

const entry = (path: string, updatedAt?: string): MetadataRoute.Sitemap[number] => ({
  url: absoluteUrl(path),
  ...(updatedAt ? { lastModified: updatedAt } : {}),
});

/** The latest of the dates given; ISO dates in UTC sort as text. Nothing when there are none. */
const latest = (dates: string[]): string | undefined => dates.filter(Boolean).sort().at(-1);

/** Every public route. The Playwright axe run reads its route list from here. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pages, services, caseStudies, towns, posts] = await Promise.all([
    PagesRepository.list(),
    ServicesRepository.list(),
    CaseStudiesRepository.list(),
    TownsRepository.list(),
    PostsRepository.list(),
  ]);
  const pageDates = new Map(pages.map(({ slug, updatedAt }) => [slug, updatedAt]));

  return [
    ...DEDICATED_SLUGS.map((slug) => entry(pagePath(slug), pageDates.get(slug))),
    entry(BLOG_PATH, latest(posts.map(({ updatedAt }) => updatedAt))),
    ...pages
      .filter(({ slug }) => !DEDICATED_PAGE_SLUGS.has(slug))
      .map(({ slug, updatedAt }) => entry(pagePath(slug), updatedAt)),
    ...services.map(({ slug, updatedAt }) => entry(servicePath(slug), updatedAt)),
    ...caseStudies.map(({ slug, updatedAt }) => entry(caseStudyPath(slug), updatedAt)),
    ...towns.map(({ slug, updatedAt }) => entry(townPath(slug), updatedAt)),
    ...posts.map(({ slug, updatedAt }) => entry(postPath(slug), updatedAt)),
  ];
}
