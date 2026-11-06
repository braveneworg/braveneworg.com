import type { Block } from 'payload';

import { linkField } from '@/lib/fields/link';

export const Hero: Block = {
  slug: 'hero',
  interfaceName: 'HeroBlock',
  fields: [
    { name: 'heading', type: 'text', required: true },
    { name: 'subheading', type: 'textarea' },
    linkField({ name: 'primaryCta', required: false }),
    linkField({ name: 'secondaryCta', required: false }),
    { name: 'image', type: 'upload', relationTo: 'media' },
  ],
};
