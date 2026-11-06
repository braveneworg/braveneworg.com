import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import { ServiceDetail } from '@/components/services/service-detail';
import { ServicesRepository } from '@/lib/repositories/ServicesRepository';
import { staticParams } from '@/lib/static-params';

export async function generateStaticParams() {
  const services = await ServicesRepository.list();

  return staticParams(
    'slug',
    services.map(({ slug }) => slug)
  );
}

export default async function ServicePage({ params }: PageProps<'/services/[slug]'>) {
  const [{ slug }, { isEnabled: draft }] = await Promise.all([params, draftMode()]);
  const service = await ServicesRepository.findBySlug(slug, { draft });

  if (!service) {
    notFound();
  }

  return <ServiceDetail service={service} />;
}
