/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { CollectionConfig } from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import { requireLoginChallenge } from '@/lib/hooks/require-login-challenge';

/** As long as a reset link lasts, so a second email could only repeat a link that still works. */
const ONE_HOUR_IN_MS = 60 * 60 * 1000;

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: {
    cookies: {
      // Payload defaults to `secure: false`. Browsers still accept a secure
      // cookie from http://localhost, so `pnpm start` works locally.
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
    },
    // Anyone can ask for a reset, and each one is a Resend send out of the
    // allowance the audit and contact emails share. Payload's default is one
    // per user every 15 seconds.
    forgotPassword: { minRequestInterval: ONE_HOUR_IN_MS },
  },
  access: {
    read: authenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  hooks: {
    // The Turnstile challenge, asked of the login operation itself so that no
    // route to it (REST, GraphQL) goes around.
    beforeOperation: [requireLoginChallenge],
  },
  fields: [],
};
