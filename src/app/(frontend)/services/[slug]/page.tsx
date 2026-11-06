import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import type { Metadata } from 'next';

import { JsonLd } from '@/components/seo/json-ld';
import { ServiceDetail } from '@/components/services/service-detail';
import { getNonce } from '@/lib/nonce';
import { ServicesRepository } from '@/lib/repositories/ServicesRepository';
import { servicePath } from '@/lib/routes';
import { breadcrumbList, service as serviceNode } from '@/lib/seo/json-ld';
import { buildMetadata } from '@/lib/seo/metadata';
import { staticParams } from '@/lib/static-params';
import type { Service } from '@/payload-types';

export async function generateStaticParams() {
  const services = await ServicesRepository.list();

  return staticParams(
    'slug',
    services.map(({ slug }) => slug)
  );
}

const loadService = async (params: PageProps<'/services/[slug]'>['params']): Promise<Service> => {
  const [{ slug }, { isEnabled: draft }] = await Promise.all([params, draftMode()]);
  const service = await ServicesRepository.findBySlug(slug, { draft });

  if (!service) {
    notFound();
  }

  return service;
};

export async function generateMetadata({ params }: PageProps<'/services/[slug]'>): Promise<Metadata> {
  const { meta, title, summary, slug } = await loadService(params);

  return buildMetadata({ meta, title, description: summary, path: servicePath(slug) });
}

export default async function ServicePage({ params }: PageProps<'/services/[slug]'>) {
  const [service, nonce] = await Promise.all([loadService(params), getNonce()]);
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
