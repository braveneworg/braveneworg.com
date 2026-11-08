import 'server-only';

import { cache } from 'react';

import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import type { ReadOptions } from '@/lib/repositories/payload-client';

interface SlugReader<TDoc> {
  findBySlug: (slug: string, options?: ReadOptions) => Promise<TDoc | null>;
}

/**
 * The document a route renders: its draft in draft mode, else a 404 if
 * unpublished. Memoised per request, so `generateMetadata` and the page share
 * one read, and so the two can never disagree about whether the document
 * exists (see `docs/lessons/react-nextjs/streamed-metadata-turns-404s-into-200s.md`).
 */
export const loadDocument = cache(async <TDoc>(reader: SlugReader<TDoc>, slug: string): Promise<TDoc> => {
  const { isEnabled: draft } = await draftMode();
  const doc = await reader.findBySlug(slug, { draft });

  if (!doc) {
    notFound();
  }

  return doc;
});
