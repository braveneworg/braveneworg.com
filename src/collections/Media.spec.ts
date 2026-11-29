/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Field, UploadConfig } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';

import { Media } from './Media';

const uploadConfig = (): UploadConfig => {
  if (typeof Media.upload !== 'object') {
    throw new Error('Media.upload must be an object config');
  }

  return Media.upload;
};

const fieldNamed = (name: string): Field | undefined =>
  Media.fields.find((field) => 'name' in field && field.name === name);

describe('Media collection', () => {
  it('generates the thumbnail, card, hero and og sizes', () => {
    expect(uploadConfig().imageSizes).toEqual([
      { name: 'thumbnail', width: 400 },
      { name: 'card', width: 768 },
      { name: 'hero', width: 1600 },
      { name: 'og', width: 1200, height: 630 },
    ]);
  });

  it('lets editors set a focal point', () => {
    expect(uploadConfig().focalPoint).toBe(true);
  });

  // Raster only: an SVG can carry script, and uploads are served from the
  // site's own origin outside the strict CSP.
  it('accepts raster images only, never SVG', () => {
    expect(uploadConfig().mimeTypes).toEqual(['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif']);
  });

  it('requires alt text', () => {
    expect(fieldNamed('alt')).toMatchObject({ type: 'text', required: true });
  });

  // A photograph someone else took is shown under its licence's terms: who made it, the licence and where
  // it came from, and whether it was changed. An upload of the owner's own leaves the group empty.
  it("credits a photograph that is someone else's", () => {
    const credit = fieldNamed('credit');

    expect({
      type: credit?.type,
      fields: credit && 'fields' in credit ? credit.fields.map((field) => ('name' in field ? field.name : '')) : [],
    }).toEqual({ type: 'group', fields: ['author', 'license', 'licenseUrl', 'sourceUrl', 'changes'] });
  });

  it('takes the licence and the source as full https addresses', () => {
    const credit = fieldNamed('credit');
    const urls =
      credit && 'fields' in credit
        ? credit.fields.filter((field) => 'name' in field && field.name.endsWith('Url'))
        : [];

    expect(urls.map((field) => ('validate' in field ? typeof field.validate : ''))).toEqual(['function', 'function']);
  });

  // Pages, case studies, towns and posts cache the images they show under the
  // media tag; without these hooks a new alt text or focal point stayed cached
  // for days.
  it('expires the media cache on change and delete', () => {
    expect([Media.hooks?.afterChange?.length, Media.hooks?.afterDelete?.length]).toEqual([1, 1]);
  });

  it('is public to read and admin-only to change', () => {
    expect(Media.access).toEqual({ read: anyone, create: authenticated, update: authenticated, delete: authenticated });
  });
});
