/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { CollectionConfig } from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import { authenticatedOrPublished } from '@/lib/access/authenticatedOrPublished';
import { slugField } from '@/lib/fields/slug';
import { draftPreview } from '@/lib/preview-url';
import { routedCollectionHooks } from '@/lib/routed-collections';

/** Who a post is by until the owner enters another name on it. */
const DEFAULT_AUTHOR = 'Michaux Kelley';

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
  hooks: routedCollectionHooks('posts'),
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField(),
    { name: 'excerpt', type: 'textarea', required: true, admin: { description: 'One or two sentences for the list.' } },
    { name: 'content', type: 'richText', required: true },
    { name: 'publishedAt', type: 'date', required: true, admin: { position: 'sidebar' } },
    {
      name: 'author',
      type: 'text',
      required: true,
      // Payload reads the default for a post saved before the field existed, so every post has a name.
      defaultValue: DEFAULT_AUTHOR,
      admin: {
        position: 'sidebar',
        description: 'Who wrote the post. The page prints it under the date, after "by".',
      },
    },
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
