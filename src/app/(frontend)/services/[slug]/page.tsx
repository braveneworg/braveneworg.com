/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Metadata } from 'next';

import { JsonLd } from '@/components/seo/json-ld';
import { ServiceDetail } from '@/components/services/service-detail';
import { loadDocument } from '@/lib/load-document';
import { getNonce } from '@/lib/nonce';
import { ServicesRepository } from '@/lib/repositories/ServicesRepository';
import { servicePath } from '@/lib/routes';
import { breadcrumbList, service as serviceNode } from '@/lib/seo/json-ld';
import { buildMetadata } from '@/lib/seo/metadata';
import { staticParams } from '@/lib/static-params';

export async function generateStaticParams() {
  const services = await ServicesRepository.list();

  return staticParams(
    'slug',
    services.map(({ slug }) => slug)
  );
}

export async function generateMetadata({ params }: PageProps<'/services/[slug]'>): Promise<Metadata> {
  const { meta, title, summary, slug } = await loadDocument(ServicesRepository, (await params).slug);

  return buildMetadata({ meta, title, description: summary, path: servicePath(slug) });
}

export default async function ServicePage({ params }: PageProps<'/services/[slug]'>) {
  const [service, nonce] = await Promise.all([loadDocument(ServicesRepository, (await params).slug), getNonce()]);
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Services', path: '/services' },
    { name: service.title, path: servicePath(service.slug) },
  ];

  return (
    <>
      <JsonLd data={[serviceNode(service), breadcrumbList(crumbs)]} nonce={nonce} />
      <ServiceDetail service={service} />
    </>
  );
}
