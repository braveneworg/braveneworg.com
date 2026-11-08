import { revalidatePath, revalidateTag } from 'next/cache';

import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload';

import type { CacheTag } from '@/lib/cache-tags';

// `{ expire: 0 }` rather than the `'max'` profile: an owner who publishes and
// reloads should see the change on that reload, not on the one after.
const EXPIRE_NOW = { expire: 0 };

interface PublicDoc {
  id: number | string;
  slug?: null | string;
  _status?: 'draft' | 'published' | null;
}

export interface RevalidateOptions {
  tag: CacheTag;
  /** The public path of a document, from `src/lib/routes.ts`. */
  path?: (slug: string) => string;
}

const revalidate = ({ tag, path }: RevalidateOptions, slugs: (null | string | undefined)[]): void => {
  revalidateTag(tag, EXPIRE_NOW);

  if (path === undefined) {
    return;
  }

  new Set(slugs.filter((slug) => typeof slug === 'string' && slug.length > 0)).forEach((slug) =>
    revalidatePath(path(String(slug)))
  );
};

/**
 * Expires `tag` and the document's path after a change visitors can see: a
 * publish, an unpublish, or any save in a collection without drafts. Autosaved
 * drafts are skipped. The seed sets `context.disableRevalidate`, because it
 * runs outside Next.js where there is no cache to expire.
 */
export const revalidateAfterChange =
  (options: RevalidateOptions): CollectionAfterChangeHook<PublicDoc> =>
  ({ doc, previousDoc, context }) => {
    const draftSave = doc._status === 'draft' && previousDoc?._status !== 'published';

    if (context.disableRevalidate || draftSave) {
      return doc;
    }

    revalidate(options, [doc.slug, previousDoc?.slug]);

    return doc;
  };

export const revalidateAfterDelete =
  (options: RevalidateOptions): CollectionAfterDeleteHook<PublicDoc> =>
  ({ doc, context }) => {
    if (!context.disableRevalidate) {
      revalidate(options, [doc.slug]);
    }

    return doc;
  };

export const revalidateGlobal =
  (tag: CacheTag): GlobalAfterChangeHook =>
  ({ doc, context }) => {
    if (!context.disableRevalidate) {
      revalidateTag(tag, EXPIRE_NOW);
    }

    return doc;
  };
