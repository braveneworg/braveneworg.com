import type { Block } from 'payload';

import { iconField } from '@/lib/fields/icon';

export const ProcessSteps: Block = {
  slug: 'processSteps',
  interfaceName: 'ProcessStepsBlock',
  fields: [
    { name: 'heading', type: 'text', required: true },
    {
      name: 'steps',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'description', type: 'textarea' },
        iconField({ description: 'Drawn beside the step number.' }),
      ],
    },
  ],
};
