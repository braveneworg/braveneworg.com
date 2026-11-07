import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { CACHE_TAGS } from '@/lib/cache-tags';
import type { CaseStudy } from '@/payload-types';

import { getPayloadClient, type ReadOptions } from './payload-client';

const readCaseStudy = async (slug: string, draft: boolean): Promise<CaseStudy | null> => {
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: 'case-studies',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    draft,
    overrideAccess: draft,
  });

  return docs[0] ?? null;
};

const readPublishedCaseStudy = async (slug: string): Promise<CaseStudy | null> => {
  'use cache';
  // A case study shows its testimonials and images.
  cacheTag(CACHE_TAGS.caseStudies, CACHE_TAGS.testimonials, CACHE_TAGS.media);
  cacheLife('days');

  return readCaseStudy(slug, false);
};

/** Published case studies, newest first. */
const list = async (): Promise<CaseStudy[]> => {
  'use cache';
  cacheTag(CACHE_TAGS.caseStudies, CACHE_TAGS.media);
  cacheLife('days');

  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: 'case-studies',
    sort: '-createdAt',
    pagination: false,
    depth: 1,
    draft: false,
    overrideAccess: false,
  });

  return docs;
};

export const CaseStudiesRepository = {
  list,
  findBySlug: (slug: string, { draft = false }: ReadOptions = {}): Promise<CaseStudy | null> =>
    draft ? readCaseStudy(slug, true) : readPublishedCaseStudy(slug),
};
