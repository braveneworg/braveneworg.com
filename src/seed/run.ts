import type { Payload } from 'payload';

import { caseStudySeeds } from './case-studies';
import { footerSeed } from './footer';
import { headerSeed } from './header';
import { buildPages } from './pages';
import { pricingSeed } from './pricing';
import type { SeedIds } from './refs';
import { serviceSeeds } from './services';
import { siteSettingsSeed } from './site-settings';
import { buildTowns } from './towns';

// The seed runs outside Next.js, where `revalidateTag` has no cache to expire
// and throws. Every hook in `src/lib/hooks/revalidate.ts` skips on this flag.
const context = { disableRevalidate: true };

type SluggedCollection = 'case-studies' | 'pages' | 'services' | 'towns';

export interface SeedSummary {
  services: number;
  'case-studies': number;
  towns: number;
  pages: number;
  globals: number;
}

const findId = async (payload: Payload, collection: SluggedCollection, slug: string): Promise<string | undefined> => {
  const { docs } = await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, depth: 0, context });

  return docs[0]?.id;
};

/**
 * Creates each document, or updates the one that already has its slug, so a
 * second run leaves exactly the same set of documents behind. `save` is given
 * the existing id, if any; it is per collection because Payload's Local API
 * types only resolve for a literal collection slug.
 */
const upsertBySlug = async <TData extends { slug: string }>(
  payload: Payload,
  collection: SluggedCollection,
  seeds: TData[],
  save: (data: TData, id: string | undefined) => Promise<{ id: string }>
): Promise<SeedIds> => {
  const ids = new Map<string, string>();

  for (const data of seeds) {
    const doc = await save(data, await findId(payload, collection, data.slug));
    ids.set(data.slug, doc.id);
  }

  return ids;
};

export const runSeed = async (payload: Payload): Promise<SeedSummary> => {
  const services = await upsertBySlug(payload, 'services', serviceSeeds, (data, id) =>
    id
      ? payload.update({ collection: 'services', id, data, depth: 0, context })
      : payload.create({ collection: 'services', data, depth: 0, context })
  );
  const caseStudies = await upsertBySlug(payload, 'case-studies', caseStudySeeds, (data, id) =>
    id
      ? payload.update({ collection: 'case-studies', id, data, depth: 0, context })
      : payload.create({ collection: 'case-studies', data, depth: 0, context })
  );
  const towns = await upsertBySlug(payload, 'towns', buildTowns({ caseStudies }), (data, id) =>
    id
      ? payload.update({ collection: 'towns', id, data, depth: 0, context })
      : payload.create({ collection: 'towns', data, depth: 0, context })
  );
  const pages = await upsertBySlug(payload, 'pages', buildPages({ services, caseStudies, towns }), (data, id) =>
    id
      ? payload.update({ collection: 'pages', id, data, depth: 0, context })
      : payload.create({ collection: 'pages', data, depth: 0, context })
  );

  await payload.updateGlobal({ slug: 'site-settings', data: siteSettingsSeed, context });
  await payload.updateGlobal({ slug: 'header', data: headerSeed, context });
  await payload.updateGlobal({ slug: 'footer', data: footerSeed, context });
  await payload.updateGlobal({ slug: 'pricing', data: pricingSeed, context });

  return {
    services: services.size,
    'case-studies': caseStudies.size,
    towns: towns.size,
    pages: pages.size,
    globals: 4,
  };
};
