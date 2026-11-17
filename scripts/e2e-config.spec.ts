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
