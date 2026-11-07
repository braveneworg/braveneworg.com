import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { CACHE_TAGS } from '@/lib/cache-tags';
import type { Service } from '@/payload-types';

import { getPayloadClient, type ReadOptions } from './payload-client';

const readServices = async (draft: boolean): Promise<Service[]> => {
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: 'services',
    sort: 'order',
    pagination: false,
    depth: 1,
    overrideAccess: draft,
  });

  return docs;
};

const readCachedServices = async (): Promise<Service[]> => {
  'use cache';
  cacheTag(CACHE_TAGS.services);
  cacheLife('days');

  return readServices(false);
};

// Services have no drafts; `draft` still skips the cache so a preview never
// shows a stale price.
const list = ({ draft = false }: ReadOptions = {}): Promise<Service[]> =>
  draft ? readServices(true) : readCachedServices();

export const ServicesRepository = {
  list,
  // A handful of packages: one cached list serves every detail page.
  findBySlug: async (slug: string, options: ReadOptions = {}): Promise<Service | null> =>
    (await list(options)).find((service) => service.slug === slug) ?? null,
};
