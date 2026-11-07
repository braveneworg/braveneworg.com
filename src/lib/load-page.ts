import 'server-only';

import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import { PagesRepository } from '@/lib/repositories/PagesRepository';
import type { Page } from '@/payload-types';

/** The `pages` document for a route: its draft in draft mode, else a 404 if unpublished. */
export const loadPage = async (slug: string): Promise<Page> => {
  const { isEnabled: draft } = await draftMode();
  const page = await PagesRepository.findBySlug(slug, { draft });

  if (!page) {
    notFound();
  }

  return page;
};
