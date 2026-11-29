/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
    {
      name: 'intro',
      type: 'textarea',
      admin: { description: 'Under the headline, and the description in a search result unless the SEO tab has one.' },
    },
    {
      name: 'localHeading',
      type: 'text',
      admin: { description: "The heading over the town's own copy, e.g. the streets or districts its customers name." },
    },
    {
      name: 'localBody',
      type: 'richText',
      admin: {
        description:
          'What is true of this town and no other: where its customers are, how they search, what a website has to do for a business here.',
      },
    },
    {
      name: 'photos',
      type: 'array',
      maxRows: 2,
      labels: { singular: 'Photograph', plural: 'Photographs' },
      admin: { description: 'The town first, then one of its neighbourhoods.' },
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', required: true },
        {
          name: 'caption',
          type: 'text',
          required: true,
          admin: { description: 'The place the photograph shows, e.g. "South White Street, downtown Wake Forest".' },
        },
      ],
    },
    {
      name: 'caseStudies',
      type: 'relationship',
      relationTo: 'case-studies',
      hasMany: true,
      admin: { description: 'Work done in or near this town.' },
    },
  ],
};
