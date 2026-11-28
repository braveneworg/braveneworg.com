/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { NumberFieldSingleValidation, Where } from 'payload';

import { isPaid, PAID } from '@/lib/audit-payment';
import type { AuditRequest } from '@/payload-types';

/**
 * The audit capacity rule, in one place and with nothing to import but
 * types and what "paid" means (`audit-payment.ts`, as pure as this module):
 * the collection, the global, the repositories and the revalidate hooks all
 * read it, and the hooks are imported by the collection.
 *
 * An audit slot is held by a Paid Audit the owner has not delivered: one
 * whose status is New or Contacted. Audit sent, Won and Lost free it. An
 * unpaid request holds nothing, so junk cannot close the form.
 */

/** How many Paid Audits the owner has in hand at once until they say otherwise. */
export const DEFAULT_AUDIT_LIMIT = 5;

/** The statuses under which a Paid Audit is still owed its video. */
const SLOT_STATUSES: readonly string[] = ['new', 'contacted'];

/** The count's filter. The same rule as `holdsAuditSlot`, for the database. */
export const SLOT_HELD: Where = { and: [PAID, { status: { in: [...SLOT_STATUSES] } }] };

/** As much of an audit request as the rule reads. */
type SlotCandidate = Partial<Pick<AuditRequest, 'status' | 'payment'>>;

/** Whether one audit request holds an audit slot. The same rule as `SLOT_HELD`, for a document. */
export const holdsAuditSlot = (request: SlotCandidate | null | undefined): boolean =>
  isPaid(request) && SLOT_STATUSES.includes(request?.status ?? '');

/** Where audits stand: the slots held against the limit the owner set. */
export interface AuditStanding {
  held: number;
  limit: number;
}

/** Every slot is held. A limit of 0 is full with nothing held: that is how the owner closes audits. */
export const auditsFull = ({ held, limit }: AuditStanding): boolean => held >= limit;

const isLimit = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;

/** The limit as stored, or the default for anything that is not a count. */
export const auditLimitOf = (value: unknown): number => (isLimit(value) ? value : DEFAULT_AUDIT_LIMIT);

/** The limit is a whole number, and unlike a price it may be 0. */
export const validateAuditLimit: NumberFieldSingleValidation = (value) =>
  isLimit(value) ? true : 'Enter a whole number, 0 or more. 0 closes audits.';

const slots = (count: number): string => (count === 1 ? 'slot' : 'slots');

/** "3 of 5 slots taken. Audits are open.": the line the owner reads on the Audit capacity screen. */
export const standingLine = ({ held, limit }: AuditStanding): string =>
  limit === 0
    ? `Audits are closed: the limit is 0. ${held} ${slots(held)} still taken.`
    : `${held} of ${limit} ${slots(limit)} taken. Audits are ${auditsFull({ held, limit }) ? 'full' : 'open'}.`;

/**
 * What a visitor reads while audits are full, until the owner writes their
 * own. The owner contacts the waitlist by hand, so the message promises a
 * person getting in touch and nothing automatic.
 */
export const DEFAULT_FULL_HEADING = 'Audits are full right now';
export const DEFAULT_FULL_MESSAGE =
  'Every audit slot is taken. Leave your email and we’ll get in touch when one opens.';

/** What a visitor reads while audits are full: the owner's wording, or the default. */
export interface FullNotice {
  heading: string;
  message: string;
}

/** Everything one read of the audit capacity gives: where audits stand, and the wording for when they are full. */
export interface CapacityStanding extends AuditStanding, FullNotice {}
