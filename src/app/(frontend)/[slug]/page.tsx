/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { notFound } from 'next/navigation';

import type { Metadata, ResolvingMetadata } from 'next';

import { RenderBlocks } from '@/components/blocks/render-blocks';
import { PageJsonLd } from '@/components/seo/page-json-ld';
import { loadDocument } from '@/lib/load-document';
import { getNonce } from '@/lib/nonce';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { DEDICATED_PAGE_SLUGS } from '@/lib/routes';
import { pageMetadata } from '@/lib/seo/page-metadata';
import { staticParams } from '@/lib/static-params';
import type { Page } from '@/payload-types';

export async function generateStaticParams() {
  const slugs = await PagesRepository.listSlugs();

  return staticParams(
    'slug',
    slugs.filter((slug) => !DEDICATED_PAGE_SLUGS.has(slug))
  );
}

/** A CMS page without a route of its own; `/home` and the like are 404s, so no page has two URLs. */
const loadCmsPage = async (params: PageProps<'/[slug]'>['params']): Promise<Page> => {
  const { slug } = await params;

  if (DEDICATED_PAGE_SLUGS.has(slug)) {
    notFound();
  }

  return loadDocument(PagesRepository, slug);
};

export async function generateMetadata({ params }: PageProps<'/[slug]'>, parent: ResolvingMetadata): Promise<Metadata> {
  return pageMetadata(await loadCmsPage(params), parent);
}

/** Any other CMS page: privacy, terms, and whatever the owner adds. */
export default async function CmsPage({ params }: PageProps<'/[slug]'>) {
  const [page, nonce] = await Promise.all([loadCmsPage(params), getNonce()]);

  return (
    <>
      <PageJsonLd page={page} nonce={nonce} />
      <RenderBlocks blocks={page.layout} />
    </>
  );
}
