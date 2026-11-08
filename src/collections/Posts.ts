import type { CollectionConfig } from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import { authenticatedOrPublished } from '@/lib/access/authenticatedOrPublished';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { slugField } from '@/lib/fields/slug';
import { revalidateAfterChange, revalidateAfterDelete } from '@/lib/hooks/revalidate';
import { draftPreview } from '@/lib/preview-url';
import { postPath } from '@/lib/routes';

const revalidateOptions = { tag: CACHE_TAGS.posts, path: postPath };

export const Posts: CollectionConfig = {
  slug: 'posts',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'publishedAt', '_status'],
    ...draftPreview('posts'),
  },
  defaultSort: '-publishedAt',
  access: {
    read: authenticatedOrPublished,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  versions: { drafts: { autosave: { interval: 375 } } },
  hooks: {
    afterChange: [revalidateAfterChange(revalidateOptions)],
    afterDelete: [revalidateAfterDelete(revalidateOptions)],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField(),
    { name: 'excerpt', type: 'textarea', required: true, admin: { description: 'One or two sentences for the list.' } },
    { name: 'content', type: 'richText', required: true },
    { name: 'publishedAt', type: 'date', required: true, admin: { position: 'sidebar' } },
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      admin: { position: 'sidebar' },
    },
    { name: 'heroImage', type: 'upload', relationTo: 'media' },
  ],
};
