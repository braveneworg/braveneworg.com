/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import path from 'node:path';

import type { Payload } from 'payload';

import { categorySeeds } from './categories';
import { mediaSeeds } from './media';
import { promoCodeShapesFrom } from './promo-code-shapes';
import { promoCodeSeedsFrom } from './promo-codes';
import { runSeed } from './run';
import { serviceSeeds } from './services';

interface StoredDoc {
  id: string;
  slug?: string;
  filename?: string;
  code?: string;
  title?: string;
  active?: boolean;
  offered?: boolean;
  _status?: string;
}

interface Call {
  op: string;
  context: unknown;
}

/**
 * Just enough of the Local API for the seed: a lookup by one field (slug,
 * filename for media, code for promo codes), create, update and updateGlobal,
 * all against in-memory arrays. No Mongo, no Payload runtime; a `filePath` becomes the stored
 * `filename`, as Payload's upload handling would make it.
 */
const fakePayload = (): { payload: Payload; store: Map<string, StoredDoc[]>; calls: Call[] } => {
  const store = new Map<string, StoredDoc[]>();
  const calls: Call[] = [];
  let nextId = 0;
  const docsIn = (collection: string): StoredDoc[] => store.get(collection) ?? [];

  const payload = {
    find: vi.fn(async ({ collection, where, context }) => {
      calls.push({ op: 'find', context });
      const matches = (doc: StoredDoc): boolean => {
        if ('slug' in where) {
          return doc.slug === where.slug.equals;
        }

        return 'code' in where ? doc.code === where.code.equals : doc.filename === where.filename.equals;
      };
      return { docs: docsIn(collection).filter(matches) };
    }),
    create: vi.fn(async ({ collection, data, filePath, context }) => {
      calls.push({ op: 'create', context });
      nextId += 1;
      const doc = { ...data, ...(filePath ? { filename: path.basename(filePath) } : {}), id: `id-${nextId}` };
      store.set(collection, [...docsIn(collection), doc]);
      return doc;
    }),
    update: vi.fn(async ({ collection, id, data, context }) => {
      calls.push({ op: 'update', context });
      const doc = { ...data, id };
      store.set(
        collection,
        docsIn(collection).map((existing) => (existing.id === id ? doc : existing))
      );
      return doc;
    }),
    updateGlobal: vi.fn(async ({ slug, data, context }) => {
      calls.push({ op: 'updateGlobal', context });
      store.set(`global:${slug}`, [{ ...data, id: slug, slug }]);
      return data;
    }),
  } as unknown as Payload;

  return { payload, store, calls };
};

const counts = (store: Map<string, StoredDoc[]>): Record<string, number> =>
  Object.fromEntries([...store].map(([collection, docs]) => [collection, docs.length]));

describe('runSeed', () => {
  it('creates every collection document and global', async () => {
    const { payload, store } = fakePayload();

    await runSeed(payload);

    expect(counts(store)).toEqual({
      media: 19,
      services: 5,
      'case-studies': 3,
      towns: 6,
      pages: 9,
      categories: 1,
      posts: 4,
      'global:site-settings': 1,
      'global:header': 1,
      'global:footer': 1,
      'global:pricing': 1,
    });
  });

  // Payload hands a call's `context` to its hooks as it is, and the Blob storage plugin keeps the file it is
  // uploading on it. With one object for every call, the first upload's state was still there for the second, and
  // of twelve photographs seeded into the production store only the first arrived.
  it('hands every call a context of its own, so no call sees what a hook left on another', async () => {
    const { payload, calls } = fakePayload();

    await runSeed(payload);

    expect(new Set(calls.map(({ context }) => context)).size).toBe(calls.length);
  });

  it('is idempotent: a second run updates the same documents instead of duplicating them', async () => {
    const { payload, store } = fakePayload();

    await runSeed(payload);
    const afterFirst = counts(store);
    await runSeed(payload);

    expect(counts(store)).toEqual(afterFirst);
  });

  it('updates by slug on the second run', async () => {
    const { payload } = fakePayload();

    await runSeed(payload);
    vi.mocked(payload.create).mockClear();
    await runSeed(payload);

    expect(vi.mocked(payload.create)).not.toHaveBeenCalled();
  });

  it('keeps each service under its first id across runs', async () => {
    const { payload, store } = fakePayload();

    await runSeed(payload);
    const firstIds = store.get('services')?.map(({ id }) => id);
    await runSeed(payload);

    expect(store.get('services')?.map(({ id }) => id)).toEqual(firstIds);
  });

  // The owner uploaded these once; the seed must never make them do it again.
  it('uploads each media file from src/seed/media the first time', async () => {
    const { payload } = fakePayload();

    await runSeed(payload);

    const uploads = vi
      .mocked(payload.create)
      .mock.calls.filter(([{ collection }]) => collection === 'media')
      .map(([{ data, filePath }]) => ({ alt: (data as { alt: string }).alt, filePath }));

    expect(uploads).toEqual(
      mediaSeeds.map(({ filename, alt }) => ({
        alt,
        filePath: path.join(import.meta.dirname, 'media', filename),
      }))
    );
  });

  it('on a second run keeps the uploaded file and refreshes only its alt text and, where it has one, its credit', async () => {
    const { payload } = fakePayload();

    await runSeed(payload);
    vi.mocked(payload.update).mockClear();
    await runSeed(payload);

    const mediaUpdates = vi
      .mocked(payload.update)
      .mock.calls.filter(([{ collection }]) => collection === 'media')
      .map(([options]) => ({ data: options.data, filePath: 'filePath' in options ? options.filePath : undefined }));

    expect(mediaUpdates).toEqual(
      mediaSeeds.map(({ alt, credit }) => ({ data: credit ? { alt, credit } : { alt }, filePath: undefined }))
    );
  });

  it('points the home hero and the case study at the uploaded NCPS screenshot', async () => {
    const { payload, store } = fakePayload();

    await runSeed(payload);

    const screenshot = store.get('media')?.find(({ filename }) => filename === 'ncpsweb-phone-1.webp')?.id;
    const home = store.get('pages')?.find(({ slug }) => slug === 'home') as
      { layout: { image?: string }[] } | undefined;
    const ncps = store.get('case-studies')?.[0] as { heroImage?: string } | undefined;

    expect({ hero: home?.layout[0]?.image, caseStudy: ncps?.heroImage }).toEqual({
      hero: screenshot,
      caseStudy: screenshot,
    });
  });

  it('turns revalidation off for every write, since no Next.js server is running', async () => {
    const { payload, calls } = fakePayload();

    await runSeed(payload);

    expect(calls.every(({ context }) => JSON.stringify(context) === '{"disableRevalidate":true}')).toBe(true);
  });

  it('reports how many documents it wrote per collection', async () => {
    const { payload } = fakePayload();

    expect(await runSeed(payload)).toEqual({
      media: mediaSeeds.length,
      services: serviceSeeds.length,
      'case-studies': 3,
      towns: 6,
      pages: 9,
      categories: categorySeeds.length,
      posts: 4,
      'promo-codes': 0,
      globals: 4,
    });
  });

  // Launch copy: the seed writes a post once and the admin owns it from then
  // on, so a re-seed can never rewrite or unpublish what the owner edited.
  describe('posts', () => {
    /** Changes the first post as an edit in the admin would, leaving the others as they are. */
    const editFirstPost = (store: Map<string, StoredDoc[]>, change: Partial<StoredDoc>): void => {
      const [first, ...rest] = store.get('posts') ?? [];

      store.set('posts', [{ ...(first as StoredDoc), ...change }, ...rest]);
    };

    // The owner published all four posts on the live site, so a new database starts with them published too.
    it('creates every post published, as the owner published them', async () => {
      const { payload, store } = fakePayload();

      await runSeed(payload);

      expect(store.get('posts')?.map(({ _status }) => _status)).toEqual([
        'published',
        'published',
        'published',
        'published',
      ]);
    });

    // A post the owner unpublished or edited stays as the admin has it: the seed only ever creates.
    it('never republishes a post the owner took back to a draft', async () => {
      const { payload, store } = fakePayload();

      await runSeed(payload);
      editFirstPost(store, { _status: 'draft' });
      await runSeed(payload);

      expect(store.get('posts')?.map(({ _status }) => _status)).toEqual([
        'draft',
        'published',
        'published',
        'published',
      ]);
    });

    it('files the first post under the seeded category', async () => {
      const { payload, store } = fakePayload();

      await runSeed(payload);

      const forOwners = store.get('categories')?.find(({ slug }) => slug === 'for-owners')?.id;
      const [post] = store.get('posts') as { categories?: string[] }[];

      expect(post?.categories).toEqual([forOwners]);
    });

    it('never updates a post that already exists', async () => {
      const { payload, store } = fakePayload();

      await runSeed(payload);
      editFirstPost(store, { title: 'Edited in the admin' });
      await runSeed(payload);

      expect(store.get('posts')?.[0]?.title).toBe('Edited in the admin');
    });

    it('reports zero posts on a run that created none', async () => {
      const { payload } = fakePayload();

      await runSeed(payload);

      expect((await runSeed(payload)).posts).toBe(0);
    });
  });

  // The codes are no part of the repository: the seed script reads the
  // owner's lists and hands them over. Launch copy too: the owner switches
  // codes off and offers one in the admin, and a re-seed must never switch
  // anything back.
  describe('promo codes', () => {
    const shapes = promoCodeShapesFrom(
      JSON.stringify(
        ['EA', 'FF', 'TH'].map((prefix) => ({ prefix, letters: 'CDFHJKMNPRTVWX', length: 5, percent: 50 }))
      )
    );
    const promoCodes = promoCodeSeedsFrom(
      [{ file: 'codes.md', text: '`EAKWTMC` `FFKWTMC` `THKWTMC`' }],
      shapes,
      '2026-11-28'
    );

    it('creates none when it is given none', async () => {
      const { payload, store } = fakePayload();

      await runSeed(payload);

      expect(store.get('promo-codes') ?? []).toEqual([]);
    });

    it('creates the codes it is given, switched on and none offered', async () => {
      const { payload, store } = fakePayload();

      await runSeed(payload, { promoCodes });

      expect((store.get('promo-codes') ?? []).map(({ code, active, offered }) => [code, active, offered])).toEqual([
        ['EAKWTMC', true, false],
        ['FFKWTMC', true, false],
        ['THKWTMC', true, false],
      ]);
    });

    it('reports how many it created', async () => {
      const { payload } = fakePayload();

      expect((await runSeed(payload, { promoCodes }))['promo-codes']).toBe(3);
    });

    it('never updates a code that already exists', async () => {
      const { payload, store } = fakePayload();

      await runSeed(payload, { promoCodes });
      const [first, ...rest] = store.get('promo-codes') as StoredDoc[];
      store.set('promo-codes', [{ ...(first as StoredDoc), active: false }, ...rest]);
      await runSeed(payload, { promoCodes });

      expect(store.get('promo-codes')?.[0]?.active).toBe(false);
    });

    it('creates only the codes a database lacks', async () => {
      const { payload } = fakePayload();

      await runSeed(payload, { promoCodes: promoCodes.slice(0, 2) });

      expect((await runSeed(payload, { promoCodes }))['promo-codes']).toBe(1);
    });

    it('reports zero codes on a run that created none', async () => {
      const { payload } = fakePayload();

      await runSeed(payload, { promoCodes });

      expect((await runSeed(payload, { promoCodes }))['promo-codes']).toBe(0);
    });
  });
});
