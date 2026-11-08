import type { Block } from 'payload';

import { linkField } from '@/lib/fields/link';

export const Hero: Block = {
  slug: 'hero',
  interfaceName: 'HeroBlock',
  fields: [
    {
      name: 'eyebrow',
      type: 'text',
      admin: { description: 'A short line above the heading, e.g. "Wake Forest, NC · Serving the Triangle".' },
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
