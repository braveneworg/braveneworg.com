/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { CollectionConfig } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { validateWebsite } from '@/lib/fields/link';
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
    {
      name: 'credit',
      type: 'group',
      admin: {
        description:
          "Only for a photograph someone else took. Its licence asks for these to be shown with it; the site prints them under the photograph. Leave empty for the business's own images.",
      },
      fields: [
        { name: 'author', type: 'text', admin: { description: 'Who took it, as the source names them.' } },
        { name: 'license', type: 'text', admin: { description: 'The licence by its short name, e.g. CC BY-SA 4.0.' } },
        {
          name: 'licenseUrl',
          type: 'text',
          validate: validateWebsite,
          admin: { description: "The licence's own page." },
        },
        {
          name: 'sourceUrl',
          type: 'text',
          validate: validateWebsite,
          admin: { description: 'The page the photograph came from.' },
        },
        {
          name: 'changes',
          type: 'text',
          admin: { description: 'What was done to it, e.g. "resized". Most licences ask for this to be said.' },
        },
      ],
    },
  ],
};
