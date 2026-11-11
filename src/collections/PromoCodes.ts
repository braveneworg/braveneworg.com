import type { CollectionAfterChangeHook, CollectionConfig, FieldHook, TextFieldValidation, Where } from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import { isPromoCode, type Ladder, normalisePromoCode, percentAfter, stepOf } from '@/lib/promo-code';

const WRONG_SHAPE = 'Seven letters: EA, FF, TH, TW or FT, then five of C D F H J K M N P R T V W X.';

/** The owner may type a code the way a visitor would; it is stored the way the form reads it. */
const normaliseCode: FieldHook = ({ value }) => (typeof value === 'string' ? normalisePromoCode(value) : value);

const validateCode: TextFieldValidation = (value) => (typeof value === 'string' && isPromoCode(value)) || WRONG_SHAPE;

/** The one definition of a Redemption: an audit request stored with the code. The repository counts with it too. */
export const redemptionsOf = (code: string): Where => ({ 'promo.code': { equals: code } });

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
 * ladder, from a live count of the audit requests that hold it. Derived,
 * never stored, so deleting an unpaid request frees its slot. One count per
 * code shown in the admin; the repository's reads skip it.
 */
const readStanding: FieldHook = async ({ data, req, context }) => {
  const { code, ladder } = (data ?? {}) as StandingData;

  if (skipsStanding(context) || !code || !ladder || ladder.length === 0) {
    return '';
  }

  const { totalDocs: redemptions } = await req.payload.count({
    collection: 'audit-requests',
    where: redemptionsOf(code),
    overrideAccess: true,
  });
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
 * The promo codes a requester may enter on the audit form for a discount off
 * the audit fee (a Promo Code in CONTEXT.md). Closed to everyone without an
 * admin session: the site reads them through the Local API. The fifty
 * seeded codes are launch copy; the owner adds, switches off and offers
 * codes here.
 */
export const PromoCodes: CollectionConfig = {
  slug: 'promo-codes',
  labels: { singular: 'Promo code', plural: 'Promo codes' },
  admin: {
    useAsTitle: 'code',
    defaultColumns: ['code', 'active', 'offered', 'standing', 'note'],
    description: 'Discounts off the website audit. A code is redeemed when an audit request is stored with it.',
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
      admin: { description: WRONG_SHAPE },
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
        description: 'Off ends the code. Requests that already hold it keep their discount.',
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
