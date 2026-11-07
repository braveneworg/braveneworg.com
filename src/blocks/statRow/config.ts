import type { Block } from 'payload';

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
      ],
    },
  ],
};
