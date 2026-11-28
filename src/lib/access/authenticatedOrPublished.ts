/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Access } from 'payload';

/**
 * Admin users read everything; everyone else reads published documents only.
 * The public site reads through the Local API in `src/lib/repositories`, which
 * asks for drafts only while Next.js draft mode is on — and draft mode is only
 * switched on by `/api/preview` after it checks `PREVIEW_SECRET` and an admin
 * session.
 */
export const authenticatedOrPublished: Access = ({ req: { user } }) =>
  user ? true : { _status: { equals: 'published' } };
