/**
 * Lighthouse CI budgets for the four pages that sell the most. Lighthouse's
 * default configuration is the mobile preset (emulated mid-range phone,
 * throttled network), which is what these budgets are for.
 *
 *   pnpm run build && pnpm lhci
 *
 * The server needs the same environment as the build; LHCI_BASE_URL and PORT
 * move it off port 3000.
 *
 * Performance must reach 0.95, or LHCI_MIN_PERFORMANCE when it is set. CI sets
 * it to 0.90 in `.github/workflows/ci.yml`: GitHub's ubuntu-latest host measured
 * /services at a steady 0.93 and /web-design/wake-forest at 0.89-0.94 on run
 * 42385118231, where an Apple-silicon Mac measures 1.00. Every other budget is
 * the same in both places. A floor that is not a score above 0 and at most 1 is
 * refused rather than read as no budget.
 */
const BASE_URL = process.env.LHCI_BASE_URL ?? 'http://localhost:3000';

const minPerformance = (raw = '0.95') => {
  const score = Number(raw);
  if (raw.trim() === '' || !(score > 0 && score <= 1)) {
    throw new Error(`LHCI_MIN_PERFORMANCE must be a score above 0 and at most 1, not "${raw}"`);
  }
  return score;
};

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
        'categories:performance': ['error', { minScore: minPerformance(process.env.LHCI_MIN_PERFORMANCE) }],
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
