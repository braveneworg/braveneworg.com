/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { CollectionConfig } from 'payload';

import { revalidateAfterChange, revalidateAfterDelete, type RevalidateOptions } from './hooks/revalidate';
import { CACHE_TAGS, type CacheTag } from './cache-tags';
import { caseStudyPath, pagePath, postPath, servicePath, townPath } from './routes';

interface RoutedCollectionConfig {
  tag: CacheTag;
  /** The public path of one document. */
  path: (slug: string) => string;
  /** Whether the collection has versions, and so drafts to preview. */
  drafts: boolean;
}

/**
 * Every collection whose documents each have a public page, and the facts
 * about it the rest of the site derives: its cache tag, its path, and
 * whether it can be previewed. Adding a collection here is what adds it to
 * the preview route and to revalidation; the repository and the page are the
 * only other things it needs.
 */
export const ROUTED_COLLECTIONS = {
  pages: { tag: CACHE_TAGS.pages, path: pagePath, drafts: true },
  services: { tag: CACHE_TAGS.services, path: servicePath, drafts: false },
  'case-studies': { tag: CACHE_TAGS.caseStudies, path: caseStudyPath, drafts: true },
  towns: { tag: CACHE_TAGS.towns, path: townPath, drafts: true },
  posts: { tag: CACHE_TAGS.posts, path: postPath, drafts: true },
} as const satisfies Record<string, RoutedCollectionConfig>;

export type RoutedCollection = keyof typeof ROUTED_COLLECTIONS;

/** The routed collections with drafts: the ones `/api/preview` accepts. */
export type PreviewCollection = {
  [TCollection in RoutedCollection]: (typeof ROUTED_COLLECTIONS)[TCollection]['drafts'] extends true
    ? TCollection
    : never;
}[RoutedCollection];

const entries = Object.entries(ROUTED_COLLECTIONS) as [RoutedCollection, RoutedCollectionConfig][];
const byCollection = new Map(entries);

export const PREVIEW_COLLECTIONS = entries
  .filter(([, { drafts }]) => drafts)
  .map(([collection]) => collection as PreviewCollection);

const configOf = (collection: RoutedCollection): RoutedCollectionConfig => {
  const config = byCollection.get(collection);

  if (!config) {
    throw new Error(`${collection} is not a routed collection`);
  }

  return config;
};

/** The public path of any routed document. */
export const documentPath = (collection: RoutedCollection, slug: string): string => configOf(collection).path(slug);

const revalidateOptions = (collection: RoutedCollection): RevalidateOptions => {
  const { tag, path } = configOf(collection);

  return { tag, path };
};

/** The hooks that expire a routed collection's tag and paths when a visitor could see the change. */
export const routedCollectionHooks = (collection: RoutedCollection): NonNullable<CollectionConfig['hooks']> => ({
  afterChange: [revalidateAfterChange(revalidateOptions(collection))],
  afterDelete: [revalidateAfterDelete(revalidateOptions(collection))],
});
