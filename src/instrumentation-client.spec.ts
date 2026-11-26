const { watch } = vi.hoisted(() => ({ watch: vi.fn() }));

vi.mock('@/lib/browser-sentry', () => ({ browserSentry: { watch } }));

describe('instrumentation-client', () => {
  it('starts watching for the moment to load Sentry', async () => {
    await import('./instrumentation-client');

    expect(watch).toHaveBeenCalledTimes(1);
  });
});
