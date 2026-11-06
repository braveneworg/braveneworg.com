import type { Block } from 'payload';

import { linkField } from '@/lib/fields/link';

export const PackagesGrid: Block = {
  slug: 'packagesGrid',
  interfaceName: 'PackagesGridBlock',
  fields: [
    { name: 'heading', type: 'text', required: true },
    { name: 'intro', type: 'textarea' },
    { name: 'services', type: 'relationship', relationTo: 'services', hasMany: true, required: true },
    linkField({ name: 'cta', required: false }),
  ],
};
