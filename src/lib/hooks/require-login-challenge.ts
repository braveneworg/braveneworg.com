/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { APIError, type CollectionBeforeOperationHook } from 'payload';

const FORBIDDEN = 403;

/**
 * Refuses a login that has not passed the Turnstile challenge
 * (`src/lib/login-challenge.ts`). It hangs on the login operation, not on a
 * URL, because every route to a login ends there: `POST /api/users/login`,
 * the `loginUser` mutation at `/api/graphql`, and whatever Payload adds next.
 * It runs before the credentials are looked at, so a refused request learns
 * nothing about them.
 *
 * The Local API is left alone: that is this server's own code, with no
 * visitor behind it.
 */
export const requireLoginChallenge: CollectionBeforeOperationHook = async ({ operation, req }) => {
  if (operation !== 'login' || req.payloadAPI === 'local') {
    return;
  }

  // Loaded when a login arrives, not with the config: the module is
  // `server-only`, and the Payload CLI and the seed load the config outside
  // Next.js, where that import throws.
  const { hasPassedLoginChallenge, LOGIN_CHALLENGE_REQUIRED } = await import('@/lib/login-challenge');

  if (!(await hasPassedLoginChallenge(req.headers))) {
    // An APIError below 500 is answered with its own message and status, in
    // the `{ errors: [{ message }] }` shape the admin's login form reads.
    throw new APIError(LOGIN_CHALLENGE_REQUIRED, FORBIDDEN);
  }
};
