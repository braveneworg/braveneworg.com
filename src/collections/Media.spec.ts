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
