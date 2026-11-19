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

  // Playwright's default is half the cores, and GitHub's runner has two: one
  // worker, so every spec waited in line behind the others while a core sat
  // idle (`Running 45 tests using 1 worker`, 2.4 minutes). A developer's
  // machine keeps the default, where half is already several.
  it('runs on every core in CI', () => {
    expect(config.workers).toBe(process.env.CI ? '100%' : undefined);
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
