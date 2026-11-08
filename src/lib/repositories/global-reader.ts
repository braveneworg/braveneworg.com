import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import type { DataFromGlobalSlug, GlobalSlug } from 'payload';

import type { CacheTag } from '@/lib/cache-tags';

import { getPayloadClient } from './payload-client';

/**
 * A visitor's read of one global, cached for days under its tag. The cached
 * function is a closure, so the slug joins its cache key and two globals
 * never share an entry.
 */
export const createGlobalReader =
  <TSlug extends GlobalSlug>(slug: TSlug, tag: CacheTag): (() => Promise<DataFromGlobalSlug<TSlug>>) =>
  async () => {
    'use cache';
    cacheTag(tag);
    cacheLife('days');

    return (await getPayloadClient()).findGlobal({ slug, depth: 1, overrideAccess: false });
  };
