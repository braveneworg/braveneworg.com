import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import type { CollectionSlug, DataFromCollectionSlug, Sort } from 'payload';

import type { CacheTag } from '@/lib/cache-tags';

import { getPayloadClient, type ReadOptions } from './payload-client';

/** The collections whose documents are addressed by slug. */
export type SluggedCollection = {
  [TSlug in CollectionSlug]: DataFromCollectionSlug<TSlug> extends { slug: string } ? TSlug : never;
}[CollectionSlug];

export interface DocumentReaderOptions<TSlug extends SluggedCollection> {
  collection: TSlug;
  /** The collection's own tag first, then the tags of everything one document embeds. */
  tags: readonly [CacheTag, ...CacheTag[]];
  /** Tags for the list, when it embeds less than a document does; default: the collection's tag. */
  listTags?: readonly CacheTag[];
  /** Relationship depth of one document. */
  depth: number;
  /** Relationship depth of the list. */
  listDepth: number;
  sort: Sort;
  /** `false` for a collection without versions: there is no draft to read, only a cache to skip. */
  drafts?: boolean;
}

export interface DocumentReader<TDoc> {
  /** Every published document, in the collection's order; in draft mode, the latest of each, uncached. */
  list: (options?: ReadOptions) => Promise<TDoc[]>;
  /** One published document, or its latest draft in draft mode, uncached. */
  findBySlug: (slug: string, options?: ReadOptions) => Promise<TDoc | null>;
  listSlugs: () => Promise<string[]>;
}

/** What one read needs to know, as plain values: a `'use cache'` closure may capture only those. */
interface ReadArgs<TSlug extends SluggedCollection> {
  collection: TSlug;
  depth: number;
  drafts: boolean;
  draft: boolean;
}

interface ListArgs<TSlug extends SluggedCollection> extends ReadArgs<TSlug> {
  sort: Sort;
}

// A visitor's read goes through the collection's access rules, which hide
// unpublished documents. Draft mode is the owner previewing, so it reads all.
// A collection without versions is never asked for a draft.
const draftArgs = (drafts: boolean, draft: boolean): { draft?: boolean; overrideAccess: boolean } =>
  drafts ? { draft, overrideAccess: draft } : { overrideAccess: draft };

const readOne = async <TSlug extends SluggedCollection>(
  slug: string,
  { collection, depth, drafts, draft }: ReadArgs<TSlug>
): Promise<DataFromCollectionSlug<TSlug> | null> => {
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection,
    where: { slug: { equals: slug } },
    limit: 1,
    depth,
    ...draftArgs(drafts, draft),
  });

  return docs[0] ?? null;
};

const readAll = async <TSlug extends SluggedCollection>({
  collection,
  depth,
  sort,
  drafts,
  draft,
}: ListArgs<TSlug>): Promise<DataFromCollectionSlug<TSlug>[]> => {
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection,
    sort,
    pagination: false,
    depth,
    ...draftArgs(drafts, draft),
  });

  return docs;
};

/**
 * The one way the site reads a content collection. A visitor's read is
 * cached for days under the given tags; the revalidate hooks expire them.
 * Draft mode reads the latest draft, past the access rules, and never touches
 * the cache.
 *
 * The cached functions are closures over the descriptor's values, which join
 * their cache keys, so two readers never share an entry. They capture values
 * only: a captured function cannot be serialised, and the build fails with
 * "Functions cannot be passed directly to Client Components".
 */
export const createDocumentReader = <TSlug extends SluggedCollection>({
  collection,
  tags,
  listTags = [tags[0]],
  depth,
  listDepth,
  sort,
  drafts = true,
}: DocumentReaderOptions<TSlug>): DocumentReader<DataFromCollectionSlug<TSlug>> => {
  type Doc = DataFromCollectionSlug<TSlug>;

  const readPublished = async (slug: string): Promise<Doc | null> => {
    'use cache';
    cacheTag(...tags);
    cacheLife('days');

    return readOne(slug, { collection, depth, drafts, draft: false });
  };

  const readAllPublished = async (): Promise<Doc[]> => {
    'use cache';
    cacheTag(...listTags);
    cacheLife('days');

    return readAll({ collection, depth: listDepth, sort, drafts, draft: false });
  };

  const list = ({ draft = false }: ReadOptions = {}): Promise<Doc[]> =>
    draft ? readAll({ collection, depth: listDepth, sort, drafts, draft: true }) : readAllPublished();

  return {
    list,
    findBySlug: (slug, { draft = false } = {}) =>
      draft ? readOne(slug, { collection, depth, drafts, draft: true }) : readPublished(slug),
    listSlugs: async () => (await list()).map(({ slug }) => slug),
  };
};
