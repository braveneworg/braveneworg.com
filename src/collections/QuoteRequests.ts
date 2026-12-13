/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { CollectionConfig, FieldHook } from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import { sourceField } from '@/lib/fields/source';
import { fullName } from '@/lib/full-name';

/**
 * The full name, written before every save from the two names it is made
 * of. A save that leaves a name out (a change of status alone) keeps the
 * stored one.
 */
const writeFullName: FieldHook = ({ siblingData, originalDoc }) => fullName({ ...originalDoc, ...siblingData });

/**
 * Leads from the `/quote` form (a Quote Request in GLOSSARY.md): what a
 * visitor wants for their website, in their own words. Closed to everyone
 * without an admin session: the server action writes through the Local API
 * with `overrideAccess: true`, so the REST and GraphQL endpoints never
 * accept a public write. The owner replies to every request by hand;
 * nothing here emails the requester, and nothing on the site reads the
 * status.
 */
export const QuoteRequests: CollectionConfig = {
  slug: 'quote-requests',
  labels: { singular: 'Quote request', plural: 'Quote requests' },
  admin: {
    useAsTitle: 'fullName',
    defaultColumns: ['fullName', 'email', 'status', 'createdAt'],
    description:
      'What visitors asked for through the quote form. Nothing is sent to them automatically: reply to each one yourself, then move its status on.',
  },
  defaultSort: '-createdAt',
  access: {
    read: authenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  fields: [
    { name: 'firstName', type: 'text', required: true },
    { name: 'lastName', type: 'text', required: true },
    {
      // Payload titles a document by one stored field, never a virtual one.
      name: 'fullName',
      type: 'text',
      label: 'Name',
      admin: { readOnly: true, description: 'The first and last name together. Written when the request is saved.' },
      hooks: { beforeChange: [writeFullName] },
    },
    { name: 'email', type: 'email', required: true },
    { name: 'phone', type: 'text' },
    { name: 'website', type: 'text', label: 'Existing website' },
    { name: 'message', type: 'textarea', required: true, label: 'What they want' },
    sourceField(),
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      admin: {
        position: 'sidebar',
        description:
          'Where the request stands. Declined is a request you turned down; Lost is one you quoted and did not win.',
      },
      options: [
        { label: 'New', value: 'new' },
        { label: 'Contacted', value: 'contacted' },
        { label: 'Quoted', value: 'quoted' },
        { label: 'Won', value: 'won' },
        { label: 'Lost', value: 'lost' },
        { label: 'Declined', value: 'declined' },
      ],
    },
    {
      name: 'internalNote',
      type: 'textarea',
      admin: { position: 'sidebar', description: 'Never shown to the requester.' },
    },
  ],
};
