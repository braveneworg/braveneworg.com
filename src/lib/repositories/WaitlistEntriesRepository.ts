/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import type { WaitlistEntry } from '@/payload-types';

import { closedStore } from './closed-store';

const store = closedStore('waitlist-entries');

/** What the waitlist form collects, already validated. */
export interface NewWaitlistEntry {
  email: string;
  phone?: string;
}

export interface WaitlistUpsert {
  entry: WaitlistEntry;
  /** True when the address was already waiting and its entry was updated instead of a second one added. */
  repeat: boolean;
}

/** A closed store: entries are written by the waitlist form and read only in the admin. */
export const WaitlistEntriesRepository = {
  /**
   * Stores a Waiting entry for the address, or updates the one it already
   * has, so the owner's list holds one line per person waiting. An address
   * the owner has already contacted starts a new entry: they are asking
   * again. A phone number given this time replaces the stored one; leaving
   * it out keeps what is there.
   */
  upsertWaiting: async ({ email, phone }: NewWaitlistEntry): Promise<WaitlistUpsert> => {
    const waiting = await store.findOne(
      { and: [{ email: { equals: email } }, { status: { equals: 'waiting' } }] },
      'createdAt'
    );

    if (waiting) {
      return { entry: await store.update(waiting.id, phone ? { phone } : {}), repeat: true };
    }

    return { entry: await store.create({ email, ...(phone ? { phone } : {}), status: 'waiting' }), repeat: false };
  },
};
