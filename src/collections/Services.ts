/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { CollectionConfig } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';
import { iconField } from '@/lib/fields/icon';
import { slugField } from '@/lib/fields/slug';
import { priceToken } from '@/lib/price-tokens';
import { routedCollectionHooks } from '@/lib/routed-collections';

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
  hooks: routedCollectionHooks('services'),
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
      admin: {
        description: `Shown as written. Name a price from Pricing by its token so it follows the setting, e.g. "from ${priceToken('launchSitePrice')}".`,
      },
    },
    {
      name: 'tiers',
      type: 'array',
      admin: {
        description: `Only for plans with more than one price, like the Care Plan. A tier's price takes a token too, e.g. "${priceToken('carePlanEssentialPrice')}/mo".`,
      },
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
