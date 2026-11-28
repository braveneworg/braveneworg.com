/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { draftMode } from 'next/headers';

import type { Metadata } from 'next';

import { JsonLd } from '@/components/seo/json-ld';
import { TownDetail } from '@/components/towns/town-detail';
import { loadDocument } from '@/lib/load-document';
import { getNonce } from '@/lib/nonce';
import { ServicesRepository } from '@/lib/repositories/ServicesRepository';
import { TownsRepository } from '@/lib/repositories/TownsRepository';
import { townPath } from '@/lib/routes';
import { breadcrumbList } from '@/lib/seo/json-ld';
import { buildMetadata } from '@/lib/seo/metadata';
import { staticParams } from '@/lib/static-params';

export async function generateStaticParams() {
  const towns = await TownsRepository.list();

  return staticParams(
    'town',
    towns.map(({ slug }) => slug)
  );
}

export async function generateMetadata({ params }: PageProps<'/web-design/[town]'>): Promise<Metadata> {
  const { meta, name, intro, slug } = await loadDocument(TownsRepository, (await params).town);

  return buildMetadata({ meta, title: `Web design in ${name}`, description: intro, path: townPath(slug) });
}

export default async function TownPage({ params }: PageProps<'/web-design/[town]'>) {
  // The services list has no draft, but a preview must still see the latest prices.
  const { isEnabled: draft } = await draftMode();
  const [town, services, towns, nonce] = await Promise.all([
    loadDocument(TownsRepository, (await params).town),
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
