import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end checks against the production build: `pnpm run build` first,
 * with the Docker Mongo up and seeded. The server reads the same environment
 * as the build (DATABASE_URL, PAYLOAD_SECRET, the Turnstile test keys, …).
 */
const PORT = Number(process.env.PORT ?? 3000);

export default defineConfig({
  testDir: '.',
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
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `pnpm start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
