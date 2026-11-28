/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import config from '../e2e/playwright.config';
import { ANALYTICS_CONSENT_KEY } from '../src/lib/analytics-consent';

/**
 * Playwright calls a test that fails and then passes on retry "flaky", and by
 * default a flaky test does not fail the run. CI retries once, so the axe
 * check timed out, passed on retry, the job went green and the merge deployed
 * (the `main` run for PR #19, 2026-11-08). A gate that a retry can switch off
 * is not a gate: a flaky test fails the run.
 */
describe('the Playwright config', () => {
  it('fails the run on a flaky test', () => {
    expect(config.failOnFlakyTests).toBe(true);
  });

  // The retry stays: a second attempt with its own trace tells a regression
  // from a one-off, and `failOnFlakyTests` makes sure it cannot pass the run.
  it('keeps one retry in CI for the second trace', () => {
    expect(config.retries).toBe(process.env.CI ? 1 : 0);
  });

  // More workers look like the obvious way to a faster CI run, and they are
  // not one. Measured on GitHub's two-core runner, same machine and same
  // build (run 44526557026, 2026-11-19): one worker took 3.0 minutes, two
  // took 3.0 and 2.8, and every test ran about 1.7 times slower. The suite
  // is bound by the processor the server and the browser share, not by
  // waiting, so a second worker adds contention and brings each test nearer
  // its timeout, where a retry fails the run. Playwright's default, half the
  // cores, is one worker there and several on a developer's machine.
  it('leaves the number of workers to Playwright', () => {
    expect(config.workers).toBeUndefined();
  });

  // Payload writes a session onto the user at every login, and two logins as
  // the one e2e admin at the same moment overwrite each other's: one token
  // then answers 403. CI's one worker never overlaps two; a laptop's several
  // did (docs/lessons/testing/two-admin-logins-at-once-drop-a-session.md).
  // Global setup logs in once, before any worker starts, and every test
  // reads that token.
  it('logs the admin in once, before any worker starts', () => {
    expect(config.globalSetup).toBe('./global-setup.ts');
  });

  // The e2e build has a measurement ID, so a first visit meets the analytics
  // consent banner, fixed over the foot of the screen. Every spec but the
  // banner's own runs as a visitor who already answered no: nothing loads
  // from Google, and nothing sits over the page under test.
  it('starts every test as a visitor who refused analytics', () => {
    expect(config.use?.storageState).toEqual({
      cookies: [],
      origins: [{ origin: config.use?.baseURL, localStorage: [{ name: ANALYTICS_CONSENT_KEY, value: 'denied' }] }],
    });
  });
});

/**
 * `e2e/audits-full.spec.ts` sets the audit capacity to zero, which closes the
 * audit form for the whole site while it runs. The suite is `fullyParallel`,
 * so run beside the others it would fail `audit-form.spec.ts`, which sends an
 * audit request, and every spec that follows a link to the audit page. It has
 * a project of its own that starts only after the main one has finished.
 */
describe('the audits-full spec', () => {
  const SPEC = 'e2e/audits-full.spec.ts';
  const OTHER = 'e2e/audit-form.spec.ts';
  const [main, auditsFull] = config.projects ?? [];
  const matches = (pattern: unknown, file: string): boolean => pattern instanceof RegExp && pattern.test(file);

  it('is left out of the parallel run, and nothing else is', () => {
    expect({
      name: main?.name,
      ignoresIt: matches(main?.testIgnore, SPEC),
      ignoresAnother: matches(main?.testIgnore, OTHER),
    }).toEqual({ name: 'chromium', ignoresIt: true, ignoresAnother: false });
  });

  it('runs in a project of its own that holds nothing else', () => {
    expect({
      name: auditsFull?.name,
      runsIt: matches(auditsFull?.testMatch, SPEC),
      runsAnother: matches(auditsFull?.testMatch, OTHER),
    }).toEqual({ name: 'audits-full', runsIt: true, runsAnother: false });
  });

  it('starts only after the parallel run has finished, one test at a time', () => {
    expect({ after: auditsFull?.dependencies, parallel: auditsFull?.fullyParallel }).toEqual({
      after: ['chromium'],
      parallel: false,
    });
  });

  it('is the only other project, on the same browser', () => {
    expect((config.projects ?? []).map(({ use }) => use?.defaultBrowserType)).toEqual(['chromium', 'chromium']);
  });
});
