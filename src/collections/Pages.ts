import type { CollectionConfig } from 'payload';

import { layoutBlocks } from '@/blocks';
import { authenticated } from '@/lib/access/authenticated';
import { authenticatedOrPublished } from '@/lib/access/authenticatedOrPublished';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { slugField } from '@/lib/fields/slug';
import { revalidateAfterChange, revalidateAfterDelete } from '@/lib/hooks/revalidate';
import { draftPreview } from '@/lib/preview-url';
import { pagePath } from '@/lib/routes';

const revalidateOptions = { tag: CACHE_TAGS.pages, path: pagePath };

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'updatedAt'],
    ...draftPreview('pages'),
  },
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
    { name: 'layout', type: 'blocks', blocks: layoutBlocks, required: true, minRows: 1 },
  ],
};
