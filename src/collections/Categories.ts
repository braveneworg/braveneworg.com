/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { CollectionConfig } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { slugField } from '@/lib/fields/slug';
import { revalidateAfterChange, revalidateAfterDelete } from '@/lib/hooks/revalidate';

const revalidateOptions = { tag: CACHE_TAGS.categories };

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: 'Category', plural: 'Categories' },
  admin: { useAsTitle: 'title' },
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
  fields: [{ name: 'title', type: 'text', required: true }, slugField()],
};
