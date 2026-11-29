/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { revalidatePath, revalidateTag } from 'next/cache';

import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload';

import { holdsAuditSlot } from '@/lib/audit-capacity';
import { CACHE_TAGS, type CacheTag } from '@/lib/cache-tags';
import type { AuditRequest } from '@/payload-types';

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

/**
 * Expires the cached audit capacity standing when an audit request starts or
 * stops holding a slot: the webhook's payment, the owner's status change.
 * Every other write to a request (a new one from the form, a remembered
 * Checkout Session, a note) leaves the count where it was and the cache
 * alone. The global's own `revalidateGlobal` hook covers a changed limit.
 */
export const revalidateAuditCapacityAfterChange: CollectionAfterChangeHook<AuditRequest> = ({
  doc,
  previousDoc,
  context,
}) => {
  if (!context.disableRevalidate && holdsAuditSlot(doc) !== holdsAuditSlot(previousDoc)) {
    revalidateTag(CACHE_TAGS.auditCapacity, EXPIRE_NOW);
  }

  return doc;
};

/** A deleted request that held a slot frees it. */
export const revalidateAuditCapacityAfterDelete: CollectionAfterDeleteHook<AuditRequest> = ({ doc, context }) => {
  if (!context.disableRevalidate && holdsAuditSlot(doc)) {
    revalidateTag(CACHE_TAGS.auditCapacity, EXPIRE_NOW);
  }

  return doc;
};
