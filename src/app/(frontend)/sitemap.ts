import type { MetadataRoute } from 'next';

import { CaseStudiesRepository } from '@/lib/repositories/CaseStudiesRepository';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { PostsRepository } from '@/lib/repositories/PostsRepository';
import { ServicesRepository } from '@/lib/repositories/ServicesRepository';
import { TownsRepository } from '@/lib/repositories/TownsRepository';
import { caseStudyPath, DEDICATED_PAGE_SLUGS, pagePath, postPath, servicePath, townPath } from '@/lib/routes';
import { absoluteUrl } from '@/lib/seo/metadata';

// Routes with code of their own. `/` is the home page.
const FIXED_PATHS = ['/', '/services', '/work', '/about', '/audit', '/contact', '/blog'];

const entry = (path: string, updatedAt?: string): MetadataRoute.Sitemap[number] => ({
  url: absoluteUrl(path),
  ...(updatedAt ? { lastModified: updatedAt } : {}),
});

/** Every public route. The Playwright axe run reads its route list from here. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pageSlugs, services, caseStudies, towns, posts] = await Promise.all([
    PagesRepository.listSlugs(),
    ServicesRepository.list(),
    CaseStudiesRepository.list(),
    TownsRepository.list(),
    PostsRepository.list(),
  ]);

  return [
    ...FIXED_PATHS.map((path) => entry(path)),
    ...pageSlugs.filter((slug) => !DEDICATED_PAGE_SLUGS.has(slug)).map((slug) => entry(pagePath(slug))),
    ...services.map(({ slug, updatedAt }) => entry(servicePath(slug), updatedAt)),
    ...caseStudies.map(({ slug, updatedAt }) => entry(caseStudyPath(slug), updatedAt)),
    ...towns.map(({ slug, updatedAt }) => entry(townPath(slug), updatedAt)),
    ...posts.map(({ slug, updatedAt }) => entry(postPath(slug), updatedAt)),
  ];
}
