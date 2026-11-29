/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { APIRequestContext } from '@playwright/test';

const required = (name: 'E2E_ADMIN_EMAIL' | 'E2E_ADMIN_PASSWORD', value: string | undefined): string => {
  if (!value) {
    throw new Error(`${name} must be set for the e2e run`);
  }

  return value;
};

/**
 * Logs the e2e admin in and returns a Payload token. Registers the first admin
 * user when the database has none (CI starts empty); after that the register
 * call is refused and the login is what counts.
 *
 * Called once per run, from global setup. Payload writes a session onto the
 * user at every login, and two logins at the same moment overwrite each
 * other's, so a token from a login beside another one can answer 403 (see
 * docs/lessons/testing/two-admin-logins-at-once-drop-a-session.md).
 */
export const logInAdmin = async (request: APIRequestContext): Promise<string> => {
  const credentials = {
    email: required('E2E_ADMIN_EMAIL', process.env.E2E_ADMIN_EMAIL),
    password: required('E2E_ADMIN_PASSWORD', process.env.E2E_ADMIN_PASSWORD),
  };

  await request.post('/api/users/first-register', { data: credentials });
  // The login sits behind the Turnstile challenge (`src/lib/login-challenge.ts`).
  // With no browser session to hold the pass, the request carries a token
  // instead; Cloudflare's test secret accepts any value.
  const login = await request.post('/api/users/login', {
    data: credentials,
    headers: { 'x-turnstile-token': 'e2e-run' },
  });

  if (!login.ok()) {
    throw new Error(`The e2e admin login answered ${login.status()}: ${await login.text()}`);
  }

  const { token } = (await login.json()) as { token: string };

  return token;
};

/**
 * The admin token global setup logged in for this run (`E2E_ADMIN_TOKEN`), for
 * checking what the site stored.
 */
export const adminToken = (): string => {
  const token = process.env.E2E_ADMIN_TOKEN;

  if (!token) {
    throw new Error(
      'E2E_ADMIN_TOKEN is not set: run the suite through e2e/playwright.config.ts, whose global setup logs in'
    );
  }

  return token;
};
