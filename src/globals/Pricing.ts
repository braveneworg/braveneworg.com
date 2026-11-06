import type { GlobalConfig } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { revalidateGlobal } from '@/lib/hooks/revalidate';

/** Prices that belong to no single package. Package prices live on each service. */
export const Pricing: GlobalConfig = {
  slug: 'pricing',
  access: { read: anyone, update: authenticated },
  hooks: { afterChange: [revalidateGlobal(CACHE_TAGS.pricing)] },
  fields: [
    {
      name: 'addOns',
      type: 'array',
      labels: { singular: 'Add-on', plural: 'Add-ons' },
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'price', type: 'text', required: true, admin: { description: 'Shown exactly as written.' } },
      ],
    },
  ],
};
