import config from '../e2e/playwright.config';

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
});
