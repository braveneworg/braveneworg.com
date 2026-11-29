/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Access } from 'payload';

/**
 * Admin users, and only for a document whose status is still `draft`. What
 * deleting an invoice or an estimate asks: a sent one is cancelled, never
 * deleted, so the page its client was sent stays and says so.
 */
export const authenticatedDrafts: Access = ({ req: { user } }) => (user ? { status: { equals: 'draft' } } : false);
