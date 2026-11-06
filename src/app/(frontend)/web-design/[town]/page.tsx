import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import type { Metadata } from 'next';

import { JsonLd } from '@/components/seo/json-ld';
import { TownDetail } from '@/components/towns/town-detail';
import { getNonce } from '@/lib/nonce';
import { ServicesRepository } from '@/lib/repositories/ServicesRepository';
import { TownsRepository } from '@/lib/repositories/TownsRepository';
import { townPath } from '@/lib/routes';
import { breadcrumbList } from '@/lib/seo/json-ld';
import { buildMetadata } from '@/lib/seo/metadata';
import { staticParams } from '@/lib/static-params';
import type { Town } from '@/payload-types';

export async function generateStaticParams() {
  const towns = await TownsRepository.list();

  return staticParams(
    'town',
    towns.map(({ slug }) => slug)
  );
}

const loadTown = async (params: PageProps<'/web-design/[town]'>['params'], draft: boolean): Promise<Town> => {
  const { town: slug } = await params;
  const town = await TownsRepository.findBySlug(slug, { draft });

  if (!town) {
    notFound();
  }

  return town;
};

export async function generateMetadata({ params }: PageProps<'/web-design/[town]'>): Promise<Metadata> {
  const { isEnabled: draft } = await draftMode();
  const { meta, name, intro, slug } = await loadTown(params, draft);

  return buildMetadata({ meta, title: `Web design in ${name}`, description: intro, path: townPath(slug) });
}

export default async function TownPage({ params }: PageProps<'/web-design/[town]'>) {
  const { isEnabled: draft } = await draftMode();
  const [town, services, towns, nonce] = await Promise.all([
    loadTown(params, draft),
    ServicesRepository.list({ draft }),
    TownsRepository.list(),
    getNonce(),
  ]);
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: `Web design in ${town.name}`, path: townPath(town.slug) },
  ];

  return (
    <>
      <JsonLd data={breadcrumbList(crumbs)} nonce={nonce} />
      <TownDetail town={town} services={services} towns={towns} />
    </>
  );
}
