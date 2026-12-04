/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Block } from 'payload';

import { linkField, validateWebsite } from '@/lib/fields/link';

export const Hero: Block = {
  slug: 'hero',
  interfaceName: 'HeroBlock',
  fields: [
    {
      ...linkField({ name: 'location', required: false }),
      admin: {
        description: 'Where the business is, linked to its map: "Wake Forest, NC" and the Google Maps address.',
      },
    },
    {
      name: 'eyebrow',
      type: 'text',
      admin: { description: 'A short line above the heading, after the location, e.g. "Serving the Triangle".' },
    },
    { name: 'heading', type: 'text', required: true },
    { name: 'subheading', type: 'textarea' },
    linkField({ name: 'primaryCta', required: false }),
    linkField({ name: 'secondaryCta', required: false }),
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'A phone screenshot, shown in a phone-shaped frame beside the heading on wide screens.' },
    },
    {
      name: 'imagePlaceholder',
      type: 'text',
      admin: {
        description:
          'Shown in the frame until the image is uploaded, e.g. "Phone screenshot: client site, above the fold". Leave empty for no frame.',
      },
    },
    {
      name: 'imageWebsite',
      type: 'text',
      validate: validateWebsite,
      admin: {
        description:
          'The site in the screenshot, starting with https://. Shown below the frame as a link that opens in a new tab. Leave empty for no link.',
      },
    },
    {
      name: 'imageCaseStudy',
      type: 'relationship',
      relationTo: 'case-studies',
      admin: {
        description:
          'The case study about the site in the screenshot. Linked above the frame once it is published. Leave empty for no link.',
      },
    },
  ],
};
