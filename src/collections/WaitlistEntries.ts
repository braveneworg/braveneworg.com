/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { CollectionConfig } from 'payload';

import { authenticated } from '@/lib/access/authenticated';

/**
 * Who asked to hear when an audit slot opens (a Waitlist Entry in
 * GLOSSARY.md): an email address, and a phone number if given, left while
 * audits are full. Closed to everyone without an admin session: the waitlist
 * form's server action writes through the Local API with
 * `overrideAccess: true`. Reopening is by hand: the owner works down the
 * list, oldest first, and marks each entry Contacted. Nothing here emails
 * anyone.
 */
export const WaitlistEntries: CollectionConfig = {
  slug: 'waitlist-entries',
  labels: { singular: 'Waitlist entry', plural: 'Waitlist entries' },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'phone', 'status', 'createdAt'],
    description:
      'People who asked to hear when an audit slot opens. Nothing is sent to them automatically: contact them yourself, then set the entry to Contacted.',
  },
  defaultSort: 'createdAt',
  access: {
    read: authenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  fields: [
    { name: 'email', type: 'email', required: true, index: true },
    { name: 'phone', type: 'text' },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'waiting',
      admin: {
        position: 'sidebar',
        description:
          'Waiting until you have contacted them. The same email left again updates its Waiting entry rather than adding a second.',
      },
      options: [
        { label: 'Waiting', value: 'waiting' },
        { label: 'Contacted', value: 'contacted' },
      ],
    },
  ],
};
