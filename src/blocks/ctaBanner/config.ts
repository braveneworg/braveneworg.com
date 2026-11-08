import type { Block } from 'payload';

import { linkField } from '@/lib/fields/link';

export const CtaBanner: Block = {
  slug: 'ctaBanner',
  interfaceName: 'CtaBannerBlock',
  fields: [
    { name: 'heading', type: 'text', required: true },
    { name: 'body', type: 'textarea' },
    linkField({ name: 'cta' }),
  ],
};
