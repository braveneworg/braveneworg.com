/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { cacheTag } from 'next/cache';

import type { Payload } from 'payload';

import { CaseStudiesRepository } from './CaseStudiesRepository';
import { PagesRepository } from './PagesRepository';
import { getPayloadClient } from './payload-client';
import { PostsRepository } from './PostsRepository';
import { ServicesRepository } from './ServicesRepository';
import { TownsRepository } from './TownsRepository';

vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const fakeFind = (): ReturnType<typeof vi.fn> => {
  const find = vi.fn(async () => ({ docs: [] }));
  const findGlobal = vi.fn(async () => ({ id: 'pricing' }));
  vi.mocked(getPayloadClient).mockResolvedValue({ find, findGlobal } as unknown as Payload);
  return find;
};

// Each repository is one descriptor handed to the document reader. What is
// pinned here is the descriptor: the collection, how deep a read goes, the
// order of the list, and which other collections' changes expire the cache.
// Every read also carries the pricing tag: its copy names prices by token.
describe('content repositories', () => {
  it.each([
    ['pages', PagesRepository, 2, ['pages', 'services', 'case-studies', 'towns', 'testimonials', 'media']],
    ['case-studies', CaseStudiesRepository, 2, ['case-studies', 'testimonials', 'media']],
    ['posts', PostsRepository, 1, ['posts', 'categories', 'media']],
    ['towns', TownsRepository, 2, ['towns', 'case-studies', 'media']],
    ['services', ServicesRepository, 1, ['services']],
  ])('reads one %s document at its depth, cached under what it embeds', async (collection, repository, depth, tags) => {
    const find = fakeFind();

    await repository.findBySlug('a-slug');

    expect({ args: find.mock.calls[0]?.[0], tags: vi.mocked(cacheTag).mock.calls[0] }).toMatchObject({
      args: { collection, depth, overrideAccess: false },
      tags: [...tags, 'pricing'],
    });
  });

  it.each([
    { collection: 'pages', repository: PagesRepository, sort: 'createdAt', depth: 0, tags: ['pages'] },
    {
      collection: 'case-studies',
      repository: CaseStudiesRepository,
      sort: 'createdAt',
      depth: 1,
      tags: ['case-studies', 'media'],
    },
    { collection: 'posts', repository: PostsRepository, sort: '-publishedAt', depth: 1, tags: ['posts', 'categories'] },
    { collection: 'towns', repository: TownsRepository, sort: 'createdAt', depth: 0, tags: ['towns'] },
    { collection: 'services', repository: ServicesRepository, sort: 'order', depth: 1, tags: ['services'] },
  ])(
    'lists $collection in order, at the list depth, cached under its tags',
    async ({ collection, repository, sort, depth, tags }) => {
      const find = fakeFind();

      await repository.list();

      expect({ args: find.mock.calls[0]?.[0], tags: vi.mocked(cacheTag).mock.calls[0] }).toMatchObject({
        args: { collection, sort, depth, pagination: false, overrideAccess: false },
        tags: [...tags, 'pricing'],
      });
    }
  );

  it.each([
    ['pages', PagesRepository],
    ['case-studies', CaseStudiesRepository],
    ['posts', PostsRepository],
    ['towns', TownsRepository],
  ])('reads %s drafts in draft mode, since the collection has versions', async (_collection, repository) => {
    const find = fakeFind();

    await repository.findBySlug('a-slug', { draft: true });

    expect(find.mock.calls[0]?.[0]).toMatchObject({ draft: true, overrideAccess: true });
  });

  it('never asks services for a draft: the collection has no versions', async () => {
    const find = fakeFind();

    await ServicesRepository.findBySlug('a-slug', { draft: true });

    expect(find.mock.calls[0]?.[0]).not.toHaveProperty('draft');
  });
});
