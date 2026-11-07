import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { CACHE_TAGS } from '@/lib/cache-tags';
import type { Post } from '@/payload-types';

import { getPayloadClient, type ReadOptions } from './payload-client';

const readPost = async (slug: string, draft: boolean): Promise<Post | null> => {
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: 'posts',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
    draft,
    overrideAccess: draft,
  });

  return docs[0] ?? null;
};

const readPublishedPost = async (slug: string): Promise<Post | null> => {
  'use cache';
  cacheTag(CACHE_TAGS.posts, CACHE_TAGS.categories, CACHE_TAGS.media);
  cacheLife('days');

  return readPost(slug, false);
};

/** Published posts, newest first. */
const list = async (): Promise<Post[]> => {
  'use cache';
  cacheTag(CACHE_TAGS.posts, CACHE_TAGS.categories);
  cacheLife('days');

  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: 'posts',
    sort: '-publishedAt',
    pagination: false,
    depth: 1,
    draft: false,
    overrideAccess: false,
  });

  return docs;
};

export const PostsRepository = {
  list,
  findBySlug: (slug: string, { draft = false }: ReadOptions = {}): Promise<Post | null> =>
    draft ? readPost(slug, true) : readPublishedPost(slug),
};
