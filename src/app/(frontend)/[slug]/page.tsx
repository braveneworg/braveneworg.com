import { notFound } from 'next/navigation';

import { RenderBlocks } from '@/components/blocks/render-blocks';
import { loadPage } from '@/lib/load-page';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { DEDICATED_PAGE_SLUGS } from '@/lib/routes';
import { staticParams } from '@/lib/static-params';

export async function generateStaticParams() {
  const slugs = await PagesRepository.listSlugs();

  return staticParams(
    'slug',
    slugs.filter((slug) => !DEDICATED_PAGE_SLUGS.has(slug))
  );
}

/** Any other CMS page: privacy, terms, and whatever the owner adds. */
export default async function CmsPage({ params }: PageProps<'/[slug]'>) {
  const { slug } = await params;

  if (DEDICATED_PAGE_SLUGS.has(slug)) {
    notFound();
  }

  const page = await loadPage(slug);

  return <RenderBlocks blocks={page.layout} />;
}
