import type { CollectionConfig } from 'payload';

import { authenticated } from '@/lib/access/authenticated';

const UTM_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

/**
 * Leads from the `/audit` form. Closed to everyone without an admin session:
 * the server action writes through the Local API with `overrideAccess: true`,
 * so the REST and GraphQL endpoints never accept a public write.
 */
export const AuditRequests: CollectionConfig = {
  slug: 'audit-requests',
  labels: { singular: 'Audit request', plural: 'Audit requests' },
  admin: {
    useAsTitle: 'businessName',
    defaultColumns: ['businessName', 'contactName', 'status', 'createdAt'],
  },
  defaultSort: '-createdAt',
  access: {
    read: authenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  fields: [
    { name: 'businessName', type: 'text', required: true },
    { name: 'websiteUrl', type: 'text', required: true },
    { name: 'contactName', type: 'text', required: true },
    { name: 'email', type: 'email', required: true },
    { name: 'phone', type: 'text' },
    { name: 'message', type: 'textarea' },
    {
      name: 'source',
      type: 'group',
      admin: { description: 'Where the request came from.' },
      fields: [
        ...UTM_FIELDS.map((name) => ({ name, type: 'text' as const, admin: { readOnly: true } })),
        { name: 'referrer', type: 'text', admin: { readOnly: true } },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      admin: { position: 'sidebar' },
      options: [
        { label: 'New', value: 'new' },
        { label: 'Contacted', value: 'contacted' },
        { label: 'Audit sent', value: 'audit-sent' },
        { label: 'Won', value: 'won' },
        { label: 'Lost', value: 'lost' },
      ],
    },
    {
      name: 'internalNote',
      type: 'textarea',
      admin: { position: 'sidebar', description: 'Never shown to the requester.' },
    },
  ],
};
