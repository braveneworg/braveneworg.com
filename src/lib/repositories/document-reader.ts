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

/**
 * The one way the site reads a content collection. A visitor's read goes
 * through the collection's access rules, which hide unpublished documents,
 * and is cached for days under the given tags; the revalidate hooks expire
 * them. Draft mode is the owner previewing: it reads the latest draft, past
 * the access rules, and never touches the cache.
 *
 * The cached functions are closures, so the descriptor's values join their
 * cache keys and two readers never share an entry.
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

  const draftArgs = (draft: boolean): { draft?: boolean; overrideAccess: boolean } =>
    drafts ? { draft, overrideAccess: draft } : { overrideAccess: draft };

  const read = async (slug: string, draft: boolean): Promise<Doc | null> => {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection,
      where: { slug: { equals: slug } },
      limit: 1,
      depth,
      ...draftArgs(draft),
    });

    return docs[0] ?? null;
  };

  const readPublished = async (slug: string): Promise<Doc | null> => {
    'use cache';
    cacheTag(...tags);
    cacheLife('days');

    return read(slug, false);
  };

  const readAll = async (draft: boolean): Promise<Doc[]> => {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection,
      sort,
      pagination: false,
      depth: listDepth,
      ...draftArgs(draft),
    });

    return docs;
  };

  const readAllPublished = async (): Promise<Doc[]> => {
    'use cache';
    cacheTag(...listTags);
    cacheLife('days');

    return readAll(false);
  };

  const list = ({ draft = false }: ReadOptions = {}): Promise<Doc[]> => (draft ? readAll(true) : readAllPublished());

  return {
    list,
    findBySlug: (slug, { draft = false } = {}) => (draft ? read(slug, true) : readPublished(slug)),
    listSlugs: async () => (await list()).map(({ slug }) => slug),
  };
};
