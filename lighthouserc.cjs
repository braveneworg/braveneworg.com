/**
 * Lighthouse CI budgets for the four pages that sell the most. Lighthouse's
 * default configuration is the mobile preset (emulated mid-range phone,
 * throttled network), which is what these budgets are for.
 *
 *   pnpm run build && pnpm lhci
 *
 * The server needs the same environment as the build; LHCI_BASE_URL and PORT
 * move it off port 3000.
 */
const BASE_URL = process.env.LHCI_BASE_URL ?? 'http://localhost:3000';

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'pnpm start',
      startServerReadyPattern: 'Ready',
      url: ['/', '/services', '/work/north-carolina-pro-services', '/web-design/wake-forest'].map(
        (path) => `${BASE_URL}${path}`
      ),
      numberOfRuns: 3,
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.95 }],
        'categories:accessibility': ['error', { minScore: 1 }],
        'categories:best-practices': ['error', { minScore: 1 }],
        'categories:seo': ['error', { minScore: 1 }],
        'largest-contentful-paint': ['error', { maxNumericValue: 2000 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0 }],
      },
    },
    upload: {
      // Reports stay on the machine (and in CI artifacts), never on a public server.
      target: 'filesystem',
      outputDir: '.lighthouseci',
    },
  },
};
