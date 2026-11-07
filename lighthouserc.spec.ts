/** The assertions `lighthouserc.cjs` builds with `LHCI_MIN_PERFORMANCE` set to `floor`, or unset. */
const loadAssertions = async (floor?: string): Promise<unknown> => {
  if (floor !== undefined) {
    vi.stubEnv('LHCI_MIN_PERFORMANCE', floor);
  }
  vi.resetModules();

  const { default: config } = await import('./lighthouserc.cjs');
  return config.ci.assert.assertions;
};

/** Every budget but performance is the same locally and in CI. */
const withPerformance = (minScore: number): Record<string, unknown> => ({
  'categories:performance': ['error', { minScore }],
  'categories:accessibility': ['error', { minScore: 1 }],
  'categories:best-practices': ['error', { minScore: 1 }],
  'categories:seo': ['error', { minScore: 1 }],
  'largest-contentful-paint': ['error', { maxNumericValue: 2000 }],
  'cumulative-layout-shift': ['error', { maxNumericValue: 0 }],
});

describe('lighthouserc assertions', () => {
  beforeEach(() => {
    vi.stubEnv('LHCI_MIN_PERFORMANCE', undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('holds performance to 0.95 by default', async () => {
    expect(await loadAssertions()).toEqual(withPerformance(0.95));
  });

  it('holds performance to the floor CI sets', async () => {
    expect(await loadAssertions('0.90')).toEqual(withPerformance(0.9));
  });

  it.each([
    ['an empty value', ''],
    ['a word', 'fast'],
    ['a percentage', '90'],
    ['zero', '0'],
    ['a negative score', '-0.5'],
    ['a score above 1', '1.5'],
  ])('refuses %s', async (_label, floor) => {
    await expect(loadAssertions(floor)).rejects.toThrow('LHCI_MIN_PERFORMANCE');
  });
});
