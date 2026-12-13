/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { CollectionConfig, FieldHook, TextFieldValidation, Where } from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import { authenticatedDrafts } from '@/lib/access/authenticatedDrafts';
import {
  actionsField,
  clientFields,
  dateSentField,
  draftOnly,
  fromField,
  lineItemsField,
  numberField,
  serviceOnly,
  standingField,
  statusField,
  tokenField,
  totalField,
} from '@/lib/fields/invoicing';
import { INVOICE_STATUSES } from '@/lib/invoicing';
import { looksLikePromoCode, normalisePromoCode } from '@/lib/promo-code';
import { invoicePath } from '@/lib/routes';

const NOT_A_CODE = 'Six to 32 letters and digits, as on the Promo codes list. Leave empty for no code.';

/** The owner may type a code the way a client would; it is stored the way the forms read it. */
const normaliseCode: FieldHook = ({ value }) => (typeof value === 'string' ? normalisePromoCode(value) : value);

/** Outline only. Whether the code exists and is switched on is asked when the invoice is sent. */
const validateCode: TextFieldValidation = (value) => !value || looksLikePromoCode(value) || NOT_A_CODE;

/**
 * An invoice's Redemption: an invoice that holds the code and was not
 * cancelled. A draft never holds one: the code the owner placed is taken
 * when the invoice is sent. The promo codes' standing and the repository
 * count with it, beside the audit requests' `redemptionsOf`.
 */
export const invoiceRedemptionsOf = (code: string): Where => ({
  and: [{ 'promo.code': { equals: code } }, { status: { not_equals: 'cancelled' } }],
});

/** The page the client reads: what the Preview button opens. A draft's page answers only to a signed-in admin. */
const preview = ({ token }: Record<string, unknown>): string | null =>
  typeof token === 'string' && token ? `${process.env.NEXT_PUBLIC_SERVER_URL ?? ''}${invoicePath(token)}` : null;

/**
 * Bills the owner sends a client (an Invoice in GLOSSARY.md). Closed to
 * everyone without an admin session: the client reads an invoice on the
 * site's own page, through its token.
 *
 * A document is fixed once it is sent, and field access is what holds it:
 * the owner's fields are `draftOnly`, and everything sending, paying and
 * cancelling write is `serviceOnly`, written past the access rules by
 * `InvoicingService` and `InvoicePaymentService` and by nothing else. The
 * rule is on the fields, so the admin, REST and GraphQL all meet it.
 */
export const Invoices: CollectionConfig = {
  slug: 'invoices',
  labels: { singular: 'Invoice', plural: 'Invoices' },
  admin: {
    useAsTitle: 'number',
    defaultColumns: ['number', 'clientName', 'total', 'standing', 'dateDue'],
    description:
      'Bills for agreed work. Save a draft, preview it, then send it: a sent invoice cannot be edited, only cancelled and sent again under a new number. It is paid in full or not at all, so a deposit is an invoice of its own.',
    preview,
  },
  defaultSort: '-createdAt',
  disableDuplicate: true,
  access: {
    read: authenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticatedDrafts,
  },
  fields: [
    actionsField(),
    numberField('invoice'),
    tokenField(),
    ...clientFields(),
    lineItemsField(),
    {
      name: 'dateDue',
      type: 'date',
      access: draftOnly,
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayOnly' },
        description: 'Leave empty for seven days after the invoice is sent.',
      },
    },
    {
      name: 'promoCode',
      type: 'text',
      access: draftOnly,
      validate: validateCode,
      hooks: { beforeValidate: [normaliseCode] },
      admin: {
        position: 'sidebar',
        description:
          'Optional. A code you place here is taken when the invoice is sent, and the client is offered no code field. Leave empty to let the client enter one where they pay.',
      },
    },
    statusField(INVOICE_STATUSES),
    standingField(),
    totalField(),
    dateSentField(),
    {
      name: 'estimate',
      type: 'relationship',
      relationTo: 'estimates',
      access: serviceOnly,
      admin: { position: 'sidebar', readOnly: true, description: 'The estimate this invoice was made from.' },
    },
    {
      name: 'promo',
      type: 'group',
      access: serviceOnly,
      admin: {
        description:
          'The promo code the invoice took: when you sent it with one, or when the client entered one. Fixed then.',
      },
      fields: [
        { name: 'code', type: 'text', index: true, admin: { readOnly: true } },
        { name: 'percent', type: 'number', admin: { readOnly: true, description: 'Percent off the total.' } },
      ],
    },
    {
      name: 'payment',
      type: 'group',
      access: serviceOnly,
      admin: { description: 'Written when Stripe collects the invoice or when you record a payment.' },
      fields: [
        {
          name: 'method',
          type: 'select',
          admin: { readOnly: true },
          options: [
            { label: 'Stripe', value: 'stripe' },
            { label: 'Check', value: 'check' },
            { label: 'Bank transfer', value: 'bank-transfer' },
            { label: 'Cash', value: 'cash' },
          ],
        },
        { name: 'paidAt', type: 'date', admin: { readOnly: true } },
        { name: 'amount', type: 'number', admin: { readOnly: true, description: 'US dollars.' } },
        { name: 'checkoutSessionId', type: 'text', index: true, admin: { readOnly: true } },
        { name: 'paymentIntentId', type: 'text', admin: { readOnly: true } },
        { name: 'customerId', type: 'text', admin: { readOnly: true } },
      ],
    },
    fromField(),
  ],
};
