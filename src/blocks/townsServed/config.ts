import type { Block } from 'payload';

export const TownsServed: Block = {
  slug: 'townsServed',
  interfaceName: 'TownsServedBlock',
  fields: [
    { name: 'heading', type: 'text', required: true },
    { name: 'intro', type: 'textarea' },
    { name: 'towns', type: 'relationship', relationTo: 'towns', hasMany: true, required: true },
  ],
};
