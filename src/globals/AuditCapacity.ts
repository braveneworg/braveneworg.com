/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { FieldHook, GlobalConfig } from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import {
  auditLimitOf,
  DEFAULT_AUDIT_LIMIT,
  DEFAULT_FULL_HEADING,
  DEFAULT_FULL_MESSAGE,
  SLOT_HELD,
  standingLine,
  validateAuditLimit,
} from '@/lib/audit-capacity';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { revalidateGlobal } from '@/lib/hooks/revalidate';

/** The context flag, read by its literal name: the linter refuses a computed key. `SKIP_STANDING` names it. */
const skipsStanding = (context: { skipStanding?: unknown }): boolean => Boolean(context.skipStanding);

/**
 * "3 of 5 slots taken. Audits are open.": a live count of the Paid Audits
 * that hold a slot, against the limit as saved. Derived on every read, never
 * stored. The site's own read skips it and counts once, in the repository.
 */
const readStanding: FieldHook = async ({ data, req, context }) => {
  if (skipsStanding(context)) {
    return '';
  }

  const { totalDocs: held } = await req.payload.count({
    collection: 'audit-requests',
    where: SLOT_HELD,
    overrideAccess: true,
  });

  return standingLine({ held, limit: auditLimitOf(data?.limit) });
};

/**
 * How many Paid Audits the owner takes on at once (Audit capacity in
 * GLOSSARY.md), and what a visitor reads while every slot is held. Unlike the
 * other globals it is closed to the public: the site reads it through the
 * Local API, past the access rules. It is not seeded: the limit starts at
 * its default and is the owner's to change.
 */
export const AuditCapacity: GlobalConfig = {
  slug: 'audit-capacity',
  label: 'Audit capacity',
  access: { read: authenticated, update: authenticated },
  hooks: { afterChange: [revalidateGlobal(CACHE_TAGS.auditCapacity)] },
  admin: {
    description:
      'How many paid audits you take on at once. A paid audit holds a slot while its status is New or Contacted; setting it to Audit sent, Won or Lost frees the slot. While every slot is taken the audit form is closed, no fee is taken, and visitors are offered the waitlist.',
  },
  fields: [
    {
      name: 'limit',
      type: 'number',
      required: true,
      defaultValue: DEFAULT_AUDIT_LIMIT,
      min: 0,
      validate: validateAuditLimit,
      admin: { step: 1, description: 'A whole number. 0 closes audits; raising it opens slots.' },
    },
    {
      name: 'standing',
      type: 'text',
      virtual: true,
      label: 'Right now',
      admin: { readOnly: true, description: 'Counted when this screen loads, against the limit as last saved.' },
      hooks: { afterRead: [readStanding] },
    },
    {
      name: 'heading',
      type: 'text',
      required: true,
      defaultValue: DEFAULT_FULL_HEADING,
      admin: { description: 'The heading a visitor reads while audits are full.' },
    },
    {
      name: 'message',
      type: 'textarea',
      required: true,
      defaultValue: DEFAULT_FULL_MESSAGE,
      admin: {
        description:
          'Shown under the heading, above the waitlist form. Nothing is sent automatically when a slot opens: you contact the waitlist yourself.',
      },
    },
  ],
};
