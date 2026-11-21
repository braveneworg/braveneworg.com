import type { CollectionConfig, FieldHook } from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import { isPaid } from '@/lib/audit-payment';
import { revalidateAuditCapacityAfterChange, revalidateAuditCapacityAfterDelete } from '@/lib/hooks/revalidate';

const UTM_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

/** The list view cannot show a group's subfield, so this virtual field reads the payment for the owner. */
const readPaymentState: FieldHook = ({ data }) => (isPaid(data) ? 'Paid' : 'Unpaid');

/**
 * Leads from the `/audit` form (an Audit Request in CONTEXT.md). Closed to
 * everyone without an admin session: the server action writes through the
 * Local API with `overrideAccess: true`, so the REST and GraphQL endpoints
 * never accept a public write. The `payment` group is written only by the
 * Stripe webhook; a request it has paid (`isPaid`) is a Paid Audit. The `promo`
 * group is the Redemption: fixed when the request is stored, and what the
 * code's standing counts. A Paid Audit whose status is New or Contacted
 * holds an audit slot (`src/lib/audit-capacity.ts`), so the hooks expire the
 * cached standing whenever a write or a deletion moves that count.
 */
export const AuditRequests: CollectionConfig = {
  slug: 'audit-requests',
  labels: { singular: 'Audit request', plural: 'Audit requests' },
  admin: {
    useAsTitle: 'businessName',
    defaultColumns: ['businessName', 'contactName', 'paymentState', 'status', 'createdAt'],
  },
  defaultSort: '-createdAt',
  access: {
    read: authenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  hooks: {
    afterChange: [revalidateAuditCapacityAfterChange],
    afterDelete: [revalidateAuditCapacityAfterDelete],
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
      name: 'payment',
      type: 'group',
      admin: { description: 'Written by Stripe through the webhook. Never edit by hand.' },
      fields: [
        // The key to the pay page: random, never the document id, never shown.
        { name: 'payToken', type: 'text', index: true, admin: { hidden: true } },
        { name: 'checkoutSessionId', type: 'text', index: true, admin: { readOnly: true } },
        { name: 'paymentIntentId', type: 'text', admin: { readOnly: true } },
        { name: 'customerId', type: 'text', admin: { readOnly: true } },
        { name: 'amount', type: 'number', admin: { readOnly: true, description: 'US dollars.' } },
        { name: 'paidAt', type: 'date', admin: { readOnly: true } },
      ],
    },
    {
      name: 'promo',
      type: 'group',
      admin: { description: 'The promo code the request was stored with. Fixed then; never edit by hand.' },
      fields: [
        { name: 'code', type: 'text', index: true, admin: { readOnly: true } },
        { name: 'percent', type: 'number', admin: { readOnly: true, description: 'Percent off.' } },
        {
          name: 'amount',
          type: 'number',
          admin: {
            readOnly: true,
            description:
              'US dollars, after the discount, at the price when stored. The charge applies the percent to the current price.',
          },
        },
      ],
    },
    {
      name: 'paymentState',
      type: 'text',
      virtual: true,
      label: 'Payment',
      admin: { position: 'sidebar', readOnly: true },
      hooks: { afterRead: [readPaymentState] },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      admin: {
        position: 'sidebar',
        description:
          'A paid audit holds an audit slot while this is New or Contacted. Audit sent, Won or Lost frees the slot.',
      },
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
