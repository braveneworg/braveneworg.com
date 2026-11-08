import type { CollectionConfig } from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import { authenticatedOrPublished } from '@/lib/access/authenticatedOrPublished';
import { slugField } from '@/lib/fields/slug';
import { draftPreview } from '@/lib/preview-url';
import { routedCollectionHooks } from '@/lib/routed-collections';

export const Towns: CollectionConfig = {
  slug: 'towns',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'updatedAt'],
    ...draftPreview('towns'),
  },
  access: {
    read: authenticatedOrPublished,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  versions: { drafts: { autosave: { interval: 375 } } },
  hooks: routedCollectionHooks('towns'),
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField('name'),
    { name: 'headline', type: 'text', required: true },
    { name: 'intro', type: 'textarea' },
    {
      name: 'caseStudies',
      type: 'relationship',
      relationTo: 'case-studies',
      hasMany: true,
      admin: { description: 'Work done in or near this town.' },
    },
  ],
};
