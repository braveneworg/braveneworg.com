import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { CACHE_TAGS } from '@/lib/cache-tags';
import type { Page } from '@/payload-types';

import { getPayloadClient, type ReadOptions } from './payload-client';

// A page's blocks embed services, case studies, towns, testimonials and
// images, so a change to any of them must expire the cached page as well.
const PAGE_TAGS = [
  CACHE_TAGS.pages,
  CACHE_TAGS.services,
  CACHE_TAGS.caseStudies,
  CACHE_TAGS.towns,
  CACHE_TAGS.testimonials,
  CACHE_TAGS.media,
];

const readPage = async (slug: string, draft: boolean): Promise<Page | null> => {
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    draft,
    // A visitor's read goes through the collection's access rules, which hide
    // unpublished pages. Draft mode is the owner previewing, so it reads all.
    overrideAccess: draft,
  });

  return docs[0] ?? null;
};

const readPublishedPage = async (slug: string): Promise<Page | null> => {
  'use cache';
  cacheTag(...PAGE_TAGS);
  cacheLife('days');

  return readPage(slug, false);
};

const listSlugs = async (): Promise<string[]> => {
  'use cache';
  cacheTag(CACHE_TAGS.pages);
  cacheLife('days');

  const payload = await getPayloadClient();
  const { docs } = await payload.find({ collection: 'pages', pagination: false, depth: 0, overrideAccess: false });

  return docs.map(({ slug }) => slug);
};

export const PagesRepository = {
  findBySlug: (slug: string, { draft = false }: ReadOptions = {}): Promise<Page | null> =>
    draft ? readPage(slug, true) : readPublishedPage(slug),
  listSlugs,
};
