/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { CollectionConfig } from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import { authenticatedOrPublished } from '@/lib/access/authenticatedOrPublished';
import { validateWebsite } from '@/lib/fields/link';
import { slugField } from '@/lib/fields/slug';
import { draftPreview } from '@/lib/preview-url';
import { routedCollectionHooks } from '@/lib/routed-collections';

export const CaseStudies: CollectionConfig = {
  slug: 'case-studies',
  labels: { singular: 'Case study', plural: 'Case studies' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'client', 'updatedAt'],
    ...draftPreview('case-studies'),
  },
  access: {
    read: authenticatedOrPublished,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  versions: { drafts: { autosave: { interval: 375 } } },
  hooks: routedCollectionHooks('case-studies'),
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField(),
    { name: 'client', type: 'text', required: true },
    {
      name: 'website',
      type: 'text',
      validate: validateWebsite,
      admin: { description: "The client's site, starting with https://." },
    },
    { name: 'summary', type: 'textarea', required: true },
    { name: 'needs', type: 'textarea', admin: { description: 'The business and what they needed.' } },
    {
      name: 'built',
      type: 'array',
      admin: { description: 'What was built.' },
      fields: [{ name: 'item', type: 'text', required: true }],
    },
    {
      name: 'metrics',
      type: 'array',
      admin: { description: 'Before-and-after numbers. Only real ones.' },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'before', type: 'text' },
        { name: 'after', type: 'text', required: true },
      ],
    },
    { name: 'testimonials', type: 'relationship', relationTo: 'testimonials', hasMany: true },
    {
      name: 'heroImage',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'The site on a phone: the screenshot in the hero of the case study.' },
    },
    {
      name: 'desktopImage',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'The site on a desktop: the screenshot beside the summary on the Work page.' },
    },
    { name: 'content', type: 'richText' },
  ],
};
