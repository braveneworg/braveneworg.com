import type { Block } from 'payload';

import { linkField } from '@/lib/fields/link';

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
  ],
};
