/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Payload } from 'payload';

import { buildCaseStudies } from './case-studies';
import { categorySeeds } from './categories';
import { footerSeed } from './footer';
import { headerSeed } from './header';
import { type MediaSeed, mediaSeeds } from './media';
import { mediaFilePath } from './media-files';
import { buildPages } from './pages';
import { buildPosts } from './posts';
import { pricingSeed } from './pricing';
import type { PromoCodeSeed } from './promo-codes';
import type { SeedIds } from './refs';
import { serviceSeeds } from './services';
import { siteSettingsSeed } from './site-settings';
import { buildTowns } from './towns';

// The seed runs outside Next.js, where `revalidateTag` has no cache to expire
// and throws. Every hook in `src/lib/hooks/revalidate.ts` skips on this flag.
/**
 * What every call the seed makes hands to Payload: no cache tag is expired
 * (there is no Next.js to expire it in). A new object each time, never one
 * shared: Payload gives a call's `context` to its hooks as it is, and a hook
 * may keep things on it. The Blob storage plugin keeps the file it is
 * uploading there, and with one object for every call the first upload's
 * state was still there for the next.
 * See `docs/lessons/payload/a-local-seed-put-prod-photos-on-a-laptop.md`.
 */
const seedContext = (): { disableRevalidate: true } => ({ disableRevalidate: true });

type SluggedCollection = 'case-studies' | 'categories' | 'pages' | 'posts' | 'services' | 'towns';

export interface SeedSummary {
  media: number;
  services: number;
  'case-studies': number;
  towns: number;
  pages: number;
  categories: number;
  /** Posts created by this run. A post that already exists is never touched. */
  posts: number;
  /** Promo codes created by this run. A code that already exists is never touched. */
  'promo-codes': number;
  globals: number;
}

const findId = async (payload: Payload, collection: SluggedCollection, slug: string): Promise<string | undefined> => {
  const { docs } = await payload.find({
    collection,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    context: seedContext(),
  });

  return docs[0]?.id;
};

const findPromoCodeId = async (payload: Payload, code: string): Promise<string | undefined> => {
  const { docs } = await payload.find({
    collection: 'promo-codes',
    where: { code: { equals: code } },
    limit: 1,
    depth: 0,
    context: seedContext(),
  });

  return docs[0]?.id;
};

const findMediaId = async (payload: Payload, filename: string): Promise<string | undefined> => {
  const { docs } = await payload.find({
    collection: 'media',
    where: { filename: { equals: filename } },
    limit: 1,
    depth: 0,
    context: seedContext(),
  });

  return docs[0]?.id;
};

/**
 * Uploads each file in `src/seed/media/` that the database does not already
 * hold under its file name, and refreshes the alt text and the credit of the
 * ones it does.
 * An existing file is never uploaded again, so the owner's uploads (and the
 * Blob URLs the site serves) survive every re-seed.
 */
const upsertMedia = async (payload: Payload, seeds: MediaSeed[]): Promise<SeedIds> => {
  const ids = new Map<string, string>();

  for (const { filename, alt, credit } of seeds) {
    const id = await findMediaId(payload, filename);
    // A seed with no credit leaves the field alone, so one the owner entered in the admin survives.
    const data = credit ? { alt, credit } : { alt };
    const doc = id
      ? await payload.update({ collection: 'media', id, data, depth: 0, context: seedContext() })
      : await payload.create({
          collection: 'media',
          data,
          filePath: mediaFilePath(filename),
          depth: 0,
          context: seedContext(),
        });
    ids.set(filename, doc.id);
  }

  return ids;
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

/**
 * Creates each document `find` does not know and leaves the others exactly
 * as they are: launch copy, which the admin owns from the first run on.
 * Returns how many were created.
 */
const createMissing = async <TData>(
  seeds: readonly TData[],
  find: (data: TData) => Promise<string | undefined>,
  create: (data: TData) => Promise<{ id: string }>
): Promise<number> => {
  let created = 0;

  for (const data of seeds) {
    if ((await find(data)) === undefined) {
      await create(data);
      created += 1;
    }
  }

  return created;
};

export interface SeedOptions {
  /**
   * The promo codes to create where the database lacks them. None by
   * default: the codes are no part of the repository, and `scripts/seed.ts`
   * reads them from the owner's lists (`promoCodeSeedsFrom`).
   */
  promoCodes?: readonly PromoCodeSeed[];
}

export const runSeed = async (payload: Payload, { promoCodes = [] }: SeedOptions = {}): Promise<SeedSummary> => {
  const media = await upsertMedia(payload, mediaSeeds);
  const services = await upsertBySlug(payload, 'services', serviceSeeds, (data, id) =>
    id
      ? payload.update({ collection: 'services', id, data, depth: 0, context: seedContext() })
      : payload.create({ collection: 'services', data, depth: 0, context: seedContext() })
  );
  const caseStudies = await upsertBySlug(payload, 'case-studies', buildCaseStudies({ media }), (data, id) =>
    id
      ? payload.update({ collection: 'case-studies', id, data, depth: 0, context: seedContext() })
      : payload.create({ collection: 'case-studies', data, depth: 0, context: seedContext() })
  );
  const towns = await upsertBySlug(payload, 'towns', buildTowns({ caseStudies, media }), (data, id) =>
    id
      ? payload.update({ collection: 'towns', id, data, depth: 0, context: seedContext() })
      : payload.create({ collection: 'towns', data, depth: 0, context: seedContext() })
  );
  const pages = await upsertBySlug(payload, 'pages', buildPages({ services, caseStudies, towns, media }), (data, id) =>
    id
      ? payload.update({ collection: 'pages', id, data, depth: 0, context: seedContext() })
      : payload.create({ collection: 'pages', data, depth: 0, context: seedContext() })
  );

  const categories = await upsertBySlug(payload, 'categories', categorySeeds, (data, id) =>
    id
      ? payload.update({ collection: 'categories', id, data, depth: 0, context: seedContext() })
      : payload.create({ collection: 'categories', data, depth: 0, context: seedContext() })
  );
  const posts = await createMissing(
    buildPosts({ categories }),
    ({ slug }) => findId(payload, 'posts', slug),
    (data) => payload.create({ collection: 'posts', data, depth: 0, context: seedContext() })
  );
  const promoCodesCreated = await createMissing(
    promoCodes,
    ({ code }) => findPromoCodeId(payload, code),
    (data) => payload.create({ collection: 'promo-codes', data, depth: 0, context: seedContext() })
  );

  await payload.updateGlobal({ slug: 'site-settings', data: siteSettingsSeed, context: seedContext() });
  await payload.updateGlobal({ slug: 'header', data: headerSeed, context: seedContext() });
  await payload.updateGlobal({ slug: 'footer', data: footerSeed, context: seedContext() });
  await payload.updateGlobal({ slug: 'pricing', data: pricingSeed, context: seedContext() });

  return {
    media: media.size,
    services: services.size,
    'case-studies': caseStudies.size,
    towns: towns.size,
    pages: pages.size,
    categories: categories.size,
    posts,
    'promo-codes': promoCodesCreated,
    globals: 4,
  };
};
