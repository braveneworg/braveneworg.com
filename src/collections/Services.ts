import type { CollectionConfig } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { iconField } from '@/lib/fields/icon';
import { slugField } from '@/lib/fields/slug';
import { revalidateAfterChange, revalidateAfterDelete } from '@/lib/hooks/revalidate';
import { servicePath } from '@/lib/routes';

const revalidateOptions = { tag: CACHE_TAGS.services, path: servicePath };

export const Services: CollectionConfig = {
  slug: 'services',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'price', 'timeline', 'order'],
  },
  defaultSort: 'order',
  access: {
    read: anyone,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  hooks: {
    afterChange: [revalidateAfterChange(revalidateOptions)],
    afterDelete: [revalidateAfterDelete(revalidateOptions)],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField(),
    { name: 'summary', type: 'textarea', required: true, admin: { description: "What's included, in one line." } },
    { name: 'included', type: 'array', fields: [{ name: 'item', type: 'text', required: true }] },
    { name: 'whoFor', type: 'textarea', admin: { description: 'Who this package is for.' } },
    {
      name: 'price',
      type: 'text',
      required: true,
      admin: { description: 'Shown exactly as written, e.g. "from $4,500".' },
    },
    {
      name: 'startingPrice',
      type: 'number',
      min: 0,
      admin: { description: 'The lowest price in US dollars, for search engines. No symbol or commas.' },
    },
    {
      name: 'tiers',
      type: 'array',
      admin: { description: 'Only for plans with more than one price, like the Care Plan.' },
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'price', type: 'text', required: true },
        { name: 'details', type: 'text' },
      ],
    },
    { name: 'timeline', type: 'text', required: true },
    {
      ...iconField({ description: 'Drawn in place of the package number.' }),
      admin: { position: 'sidebar', description: 'Drawn in place of the package number.' },
    },
    {
      name: 'highlight',
      type: 'text',
      admin: {
        position: 'sidebar',
        description: 'A short tag after the title, e.g. "Most chosen". Leave empty unless it is true.',
      },
    },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Show on the home page.' },
    },
    { name: 'order', type: 'number', required: true, admin: { position: 'sidebar' } },
  ],
};
