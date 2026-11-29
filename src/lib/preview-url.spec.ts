/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { CollectionConfig, PayloadRequest } from 'payload';

import { draftPreview, previewUrl } from './preview-url';

type Admin = NonNullable<CollectionConfig['admin']>;
type LivePreviewUrl = Extract<NonNullable<NonNullable<Admin['livePreview']>['url']>, (...args: never[]) => unknown>;
type LivePreviewArgs = Parameters<LivePreviewUrl>[0];
type Preview = NonNullable<Admin['preview']>;

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');
  vi.stubEnv('PREVIEW_SECRET', 'test-preview-secret');
});

describe('previewUrl', () => {
  it('points at the preview route with the secret, collection and slug', () => {
    const url = new URL(previewUrl('pages', 'home'));

    expect({
      origin: url.origin,
      pathname: url.pathname,
      params: Object.fromEntries(url.searchParams),
    }).toEqual({
      origin: 'https://braveneworg.test',
      pathname: '/api/preview',
      params: { secret: 'test-preview-secret', collection: 'pages', slug: 'home' },
    });
  });

  it('builds a relative URL with an empty secret when the env is not set', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', undefined);
    vi.stubEnv('PREVIEW_SECRET', undefined);

    expect(previewUrl('pages', 'home')).toBe('/api/preview?secret=&collection=pages&slug=home');
  });

  it('sends an empty slug for a document that has none yet', () => {
    expect(new URL(previewUrl('posts', undefined)).searchParams.get('slug')).toBe('');
  });
});

describe('draftPreview', () => {
  it('gives the live preview pane the preview URL for the document being edited', () => {
    const url = draftPreview('towns').livePreview?.url as LivePreviewUrl;

    expect(url({ data: { slug: 'cary' } } as unknown as LivePreviewArgs)).toBe(previewUrl('towns', 'cary'));
  });

  it('gives the Preview button the same URL', () => {
    const preview = draftPreview('case-studies').preview as Preview;

    expect(
      preview({ slug: 'north-carolina-pro-services' }, { locale: 'en', req: {} as PayloadRequest, token: null })
    ).toBe(previewUrl('case-studies', 'north-carolina-pro-services'));
  });

  it('copes with a document whose slug is not a string yet', () => {
    const preview = draftPreview('pages').preview as Preview;

    expect(preview({}, { locale: 'en', req: {} as PayloadRequest, token: null })).toBe(previewUrl('pages', ''));
  });
});
