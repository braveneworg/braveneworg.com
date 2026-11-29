/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { GlobalConfig } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { validateWebsite } from '@/lib/fields/link';
import { revalidateGlobal } from '@/lib/hooks/revalidate';

/** Business details used in the header, footer and structured data. */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  access: { read: anyone, update: authenticated },
  hooks: { afterChange: [revalidateGlobal(CACHE_TAGS.siteSettings)] },
  fields: [
    { name: 'businessName', type: 'text', required: true },
    {
      name: 'ownerName',
      type: 'text',
      label: 'Your name',
      admin: {
        description:
          'Your own name. An invoice or an estimate is from the business and names you as the person to contact, so one cannot be sent until this is filled in. Like everything here, it is public.',
      },
    },
    {
      name: 'description',
      type: 'textarea',
      required: true,
      admin: { description: 'One sentence about the business, used by search engines.' },
    },
    {
      name: 'phone',
      type: 'text',
      required: true,
      admin: { description: 'As it should be shown, e.g. (919) 555-0100.' },
    },
    { name: 'email', type: 'email', required: true },
    { name: 'locality', type: 'text', required: true, admin: { description: 'Town the business is based in.' } },
    { name: 'region', type: 'text', required: true, admin: { description: 'State, e.g. NC.' } },
    {
      name: 'mapsUrl',
      type: 'text',
      validate: validateWebsite,
      admin: { description: 'The Google Maps address of the town; every mention of it in the footer links there.' },
    },
    {
      name: 'profiles',
      type: 'array',
      labels: { singular: 'Profile', plural: 'Profiles' },
      admin: {
        description:
          'Where else the business has a page of its own: its Google Business Profile, LinkedIn, Facebook. Search engines read these as the same business. Leave empty until a profile exists.',
      },
      fields: [{ name: 'url', type: 'text', required: true, validate: validateWebsite }],
    },
  ],
};
