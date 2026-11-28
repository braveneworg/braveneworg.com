/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { CaseStudies } from '@/collections/CaseStudies';
import { Pages } from '@/collections/Pages';
import { Posts } from '@/collections/Posts';
import { Services } from '@/collections/Services';
import { Towns } from '@/collections/Towns';

import {
  documentPath,
  PREVIEW_COLLECTIONS,
  ROUTED_COLLECTIONS,
  type RoutedCollection,
  routedCollectionHooks,
} from './routed-collections';
import { caseStudyPath, pagePath, postPath, servicePath, townPath } from './routes';

describe('ROUTED_COLLECTIONS', () => {
  // The descriptor is the one place a collection's public facts live; the
  // config it describes must exist under that slug.
  it('names every collection with a public page by its config slug', () => {
    expect(Object.keys(ROUTED_COLLECTIONS).sort()).toEqual(
      [Pages.slug, Services.slug, CaseStudies.slug, Towns.slug, Posts.slug].sort()
    );
  });

  it('tags each collection with its own slug', () => {
    expect(Object.entries(ROUTED_COLLECTIONS).map(([collection, { tag }]) => [collection, tag])).toEqual([
      ['pages', 'pages'],
      ['services', 'services'],
      ['case-studies', 'case-studies'],
      ['towns', 'towns'],
      ['posts', 'posts'],
    ]);
  });
});

describe('documentPath', () => {
  it.each([
    ['pages', 'home', pagePath('home')],
    ['pages', 'privacy', pagePath('privacy')],
    ['case-studies', 'north-carolina-pro-services', caseStudyPath('north-carolina-pro-services')],
    ['towns', 'cary', townPath('cary')],
    ['posts', 'a-post', postPath('a-post')],
    ['services', 'rebuild', servicePath('rebuild')],
  ] as const)('finds the path of a %s document', (collection, slug, path) => {
    expect(documentPath(collection, slug)).toBe(path);
  });

  it('refuses a collection it does not know, rather than guessing a path', () => {
    expect(() => documentPath('users' as RoutedCollection, 'x')).toThrow('users');
  });
});

describe('PREVIEW_COLLECTIONS', () => {
  // Only a collection with versions has a draft to preview.
  it('is every routed collection with drafts', () => {
    expect(PREVIEW_COLLECTIONS).toEqual(['pages', 'case-studies', 'towns', 'posts']);
  });
});

describe('routedCollectionHooks', () => {
  it('gives a collection one revalidate hook for changes and one for deletes', () => {
    const hooks = routedCollectionHooks('towns');

    expect([hooks.afterChange?.length, hooks.afterDelete?.length]).toEqual([1, 1]);
  });
});
