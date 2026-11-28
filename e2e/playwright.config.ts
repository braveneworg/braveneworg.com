/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { defineConfig, devices } from '@playwright/test';

import { ANALYTICS_CONSENT_KEY } from '../src/lib/analytics-consent';

/**
 * End-to-end checks against the production build: `pnpm run build` first,
 * with the Docker Mongo up and seeded. The server reads the same environment
 * as the build (DATABASE_URL, PAYLOAD_SECRET, the Turnstile test keys, …).
 */
const PORT = Number(process.env.PORT ?? 3000);
const BASE_URL = `http://localhost:${PORT}`;

/**
 * Sets the audit capacity to zero, which closes the audit form for the whole
 * site while it runs. Beside the other specs it would fail every one that
 * sends an audit request or follows a link to the audit page, so it has a
 * project of its own that starts when the parallel run has finished.
 */
const AUDITS_FULL_SPEC = /audits-full\.spec\.ts$/;

export default defineConfig({
  testDir: '.',
  // One admin login for the run (`e2e/global-setup.ts`): two at once drop a session.
  globalSetup: './global-setup.ts',
  // Parallel, with the number of workers left to Playwright: half the cores,
  // which is one on GitHub's two-core runner. A second worker was measured
  // there and bought nothing; the suite is bound by the processor, not by
  // waiting (`scripts/e2e-config.spec.ts` has the numbers).
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // A test that fails and then passes on retry is "flaky", and by default a
  // flaky test does not fail the run. With the retry above, a timeout in the
  // axe check went green and the merge deployed. The retry stays for its second
  // trace; the run fails all the same.
  failOnFlakyTests: true,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    // The build under test has a Google Analytics measurement ID, so a first
    // visit meets the consent banner, fixed over the foot of the screen.
    // Every test starts as a visitor who already answered "No thanks":
    // nothing loads from Google and nothing sits over the page under test.
    // `analytics-consent.spec.ts` clears this to meet the banner itself.
    storageState: {
      cookies: [],
      origins: [{ origin: BASE_URL, localStorage: [{ name: ANALYTICS_CONSENT_KEY, value: 'denied' }] }],
    },
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: AUDITS_FULL_SPEC },
    {
      name: 'audits-full',
      use: { ...devices['Desktop Chrome'] },
      testMatch: AUDITS_FULL_SPEC,
      dependencies: ['chromium'],
      fullyParallel: false,
    },
  ],
  webServer: {
    command: `pnpm start -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
