/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type {
  CollectionAfterChangeHook,
  CollectionConfig,
  FieldHook,
  Payload,
  TextFieldValidation,
  Where,
} from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import { type Ladder, looksLikePromoCode, normalisePromoCode, percentAfter, stepOf } from '@/lib/promo-code';

/** The outline is all the admin checks: a code's shape is the owner's, set where they seed (`PROMO_CODE_SHAPES`). */
const NOT_A_CODE = 'Six to 32 letters and digits.';

/** The owner may type a code the way a visitor would; it is stored the way the form reads it. */
const normaliseCode: FieldHook = ({ value }) => (typeof value === 'string' ? normalisePromoCode(value) : value);

const validateCode: TextFieldValidation = (value) =>
  (typeof value === 'string' && looksLikePromoCode(value)) || NOT_A_CODE;

/** A Redemption by an audit request: one stored with the code, paid or not. */
export const redemptionsOf = (code: string): Where => ({ 'promo.code': { equals: code } });

/**
 * A Redemption by an invoice: one that holds the code and was not cancelled,
 * so cancelling an invoice frees its slot. A draft never holds one: the code
 * the owner placed is taken when the invoice is sent.
 */
export const invoiceRedemptionsOf = (code: string): Where => ({
  and: [{ 'promo.code': { equals: code } }, { status: { not_equals: 'cancelled' } }],
});

/**
 * How many Redemptions a code has had: the one count, from the audit
 * requests and the invoices that hold it. Derived, never stored. The
 * standing below and the repository both ask it.
 */
export const countRedemptions = async (payload: Pick<Payload, 'count'>, code: string): Promise<number> => {
  const [requests, invoices] = await Promise.all([
    payload.count({ collection: 'audit-requests', where: redemptionsOf(code), overrideAccess: true }),
    payload.count({ collection: 'invoices', where: invoiceRedemptionsOf(code), overrideAccess: true }),
  ]);

  return requests.totalDocs + invoices.totalDocs;
};

/** A read that sets this on its context skips the standing's count: the site's own reads, which count on their own. */
export const SKIP_STANDING = 'skipStanding';

/** The context flag, read by its literal name: the linter refuses a computed key. */
const skipsStanding = (context: { skipStanding?: unknown }): boolean => Boolean(context.skipStanding);

interface StandingData {
  code?: string;
  ladder?: Ladder;
}

/**
 * "4 redemptions, step 2 of 3: 20% off next": where the code is on its
 * ladder, from a live count of the audit requests and invoices that hold it.
 * Derived, never stored, so deleting an unpaid request or cancelling an
 * invoice frees its slot. One count per code shown in the admin; the
 * repository's reads skip it.
 */
const readStanding: FieldHook = async ({ data, req, context }) => {
  const { code, ladder } = (data ?? {}) as StandingData;

  if (skipsStanding(context) || !code || !ladder || ladder.length === 0) {
    return '';
  }

  const redemptions = await countRedemptions(req.payload, code);
  const noun = redemptions === 1 ? 'redemption' : 'redemptions';
  const step = ladder.length > 1 ? `, step ${stepOf(ladder, redemptions)} of ${ladder.length}` : '';

  return `${redemptions} ${noun}${step}: ${percentAfter(ladder, redemptions)}% off next`;
};

/**
 * The site offers one code. Flagging a code as offered unflags every other,
 * so switching the offered code is one edit and two can never be flagged at
 * once. The sweep's own writes carry a context flag so they never sweep.
 */
const sweepOffered: CollectionAfterChangeHook = async ({ doc, context, req }) => {
  if (doc.offered && !context.offeredSweep) {
    await req.payload.update({
      collection: 'promo-codes',
      where: { and: [{ offered: { equals: true } }, { id: { not_equals: doc.id } }] },
      data: { offered: false },
      overrideAccess: true,
      context: { offeredSweep: true },
    });
  }

  return doc;
};

/**
 * The promo codes that take a percent off the audit fee or off an invoice (a
 * Promo Code in GLOSSARY.md). Closed to everyone without an
 * admin session: the site reads them through the Local API. The
 * seeded codes are launch copy, read from the owner's lists outside the
 * repository; the owner adds, switches off and offers codes here.
 */
export const PromoCodes: CollectionConfig = {
  slug: 'promo-codes',
  labels: { singular: 'Promo code', plural: 'Promo codes' },
  admin: {
    useAsTitle: 'code',
    defaultColumns: ['code', 'active', 'offered', 'standing', 'note'],
    description:
      'Discounts off the website audit or off an invoice. A code is redeemed when an audit request is stored with it, when you send an invoice with it, or when a client enters it on an invoice. Any code that is switched on works on any invoice.',
  },
  defaultSort: 'code',
  access: {
    read: authenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  hooks: { afterChange: [sweepOffered] },
  fields: [
    {
      name: 'code',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      validate: validateCode,
      hooks: { beforeValidate: [normaliseCode] },
      admin: { description: NOT_A_CODE },
    },
    {
      name: 'ladder',
      type: 'array',
      required: true,
      minRows: 1,
      labels: { singular: 'Step', plural: 'Steps' },
      admin: {
        description:
          'Each step: how many redemptions at what percent. After the last step the code stays at that percent until it is switched off.',
      },
      fields: [
        { name: 'redemptions', type: 'number', required: true, min: 1 },
        // 99 at most: a $0 audit would open a Checkout Session Stripe cannot
        // complete, and the webhook records only a paid session.
        { name: 'percent', type: 'number', required: true, min: 1, max: 99 },
      ],
    },
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        position: 'sidebar',
        description: 'Off ends the code. Requests and invoices that already hold it keep their discount.',
      },
    },
    {
      name: 'offered',
      type: 'checkbox',
      label: 'Offered on the site',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'The one code the "Request one" form emails. Turning this on turns it off on every other code.',
      },
    },
    {
      name: 'standing',
      type: 'text',
      virtual: true,
      admin: { position: 'sidebar', readOnly: true },
      hooks: { afterRead: [readStanding] },
    },
    {
      name: 'note',
      type: 'textarea',
      admin: { position: 'sidebar', description: 'Where the code was handed out. Never shown to visitors.' },
    },
  ],
};
