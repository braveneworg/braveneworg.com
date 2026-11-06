import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { CACHE_TAGS } from '@/lib/cache-tags';
import type { Town } from '@/payload-types';

import { getPayloadClient, type ReadOptions } from './payload-client';

const readTown = async (slug: string, draft: boolean): Promise<Town | null> => {
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: 'towns',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    draft,
    overrideAccess: draft,
  });

  return docs[0] ?? null;
};

const readPublishedTown = async (slug: string): Promise<Town | null> => {
  'use cache';
  // A town page shows its case studies and their images.
  cacheTag(CACHE_TAGS.towns, CACHE_TAGS.caseStudies, CACHE_TAGS.media);
  cacheLife('days');

  return readTown(slug, false);
};

/** Published towns, oldest first: the order the business plan lists them. */
const list = async (): Promise<Town[]> => {
  'use cache';
  cacheTag(CACHE_TAGS.towns);
  cacheLife('days');

  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: 'towns',
    sort: 'createdAt',
    pagination: false,
    depth: 0,
    draft: false,
    overrideAccess: false,
  });

  return docs;
};

export const TownsRepository = {
  list,
  findBySlug: (slug: string, { draft = false }: ReadOptions = {}): Promise<Town | null> =>
    draft ? readTown(slug, true) : readPublishedTown(slug),
};
