import type { Block } from 'payload';

import { iconField } from '@/lib/fields/icon';
import { linkField } from '@/lib/fields/link';

export const CtaBanner: Block = {
  slug: 'ctaBanner',
  interfaceName: 'CtaBannerBlock',
  fields: [
    { name: 'heading', type: 'text', required: true },
    { name: 'body', type: 'textarea' },
    iconField({ description: 'Drawn beside the heading.' }),
    linkField({ name: 'cta' }),
  ],
};
