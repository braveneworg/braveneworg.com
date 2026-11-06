import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import { TownDetail } from '@/components/towns/town-detail';
import { ServicesRepository } from '@/lib/repositories/ServicesRepository';
import { TownsRepository } from '@/lib/repositories/TownsRepository';
import { staticParams } from '@/lib/static-params';

export async function generateStaticParams() {
  const towns = await TownsRepository.list();

  return staticParams(
    'town',
    towns.map(({ slug }) => slug)
  );
}

export default async function TownPage({ params }: PageProps<'/web-design/[town]'>) {
  const [{ town: slug }, { isEnabled: draft }] = await Promise.all([params, draftMode()]);
  const [town, services, towns] = await Promise.all([
    TownsRepository.findBySlug(slug, { draft }),
    ServicesRepository.list({ draft }),
    TownsRepository.list(),
  ]);

  if (!town) {
    notFound();
  }

  return <TownDetail town={town} services={services} towns={towns} />;
}
