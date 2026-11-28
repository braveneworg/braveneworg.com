/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { type FullConfig, request } from '@playwright/test';

import { logInAdmin } from './admin';

/**
 * Logs the e2e admin in once for the whole run. Playwright starts the web
 * server before global setup and spawns the workers after it, with this
 * process's environment, so every test reads the one token in
 * `E2E_ADMIN_TOKEN` through `adminToken()` and no two logins ever run side
 * by side.
 */
const globalSetup = async ({ projects }: FullConfig): Promise<void> => {
  const api = await request.newContext({ baseURL: projects.at(0)?.use.baseURL });

  try {
    process.env.E2E_ADMIN_TOKEN = await logInAdmin(api);
  } finally {
    await api.dispose();
  }
};

export default globalSetup;
