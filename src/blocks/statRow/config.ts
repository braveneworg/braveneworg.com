import type { Block } from 'payload';

import { iconField } from '@/lib/fields/icon';
import { validateHref } from '@/lib/fields/link';

export const StatRow: Block = {
  slug: 'statRow',
  interfaceName: 'StatRowBlock',
  fields: [
    {
      name: 'stats',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        { name: 'value', type: 'text', required: true },
        { name: 'label', type: 'text', required: true },
        iconField({ description: 'Drawn above the value.' }),
        {
          name: 'href',
          type: 'text',
          validate: validateHref,
          admin: { description: 'Links the label, e.g. "found in Google Maps" to the map.' },
        },
      ],
    },
  ],
};
