import type { CollectionConfig } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { revalidateAfterChange, revalidateAfterDelete } from '@/lib/hooks/revalidate';

// Pages, case studies, towns and posts cache the images they show under this
// tag, so a new alt text or focal point must expire them too.
const revalidateOptions = { tag: CACHE_TAGS.media };

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: anyone,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  hooks: {
    afterChange: [revalidateAfterChange(revalidateOptions)],
    afterDelete: [revalidateAfterDelete(revalidateOptions)],
  },
  upload: {
    // Raster only: an SVG can carry script, and uploads are served from the
    // Blob CDN (or this site's `/api`), where the strict CSP does not apply.
    mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif'],
    focalPoint: true,
    imageSizes: [
      { name: 'thumbnail', width: 400 },
      { name: 'card', width: 768 },
      { name: 'hero', width: 1600 },
      { name: 'og', width: 1200, height: 630 },
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
};
