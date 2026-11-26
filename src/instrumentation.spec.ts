const { captureRequestError, startServerSentry } = vi.hoisted(() => ({
  captureRequestError: vi.fn(),
  startServerSentry: vi.fn(),
}));

vi.mock('@sentry/nextjs', () => ({ captureRequestError }));
vi.mock('@/lib/server-sentry', () => ({ startServerSentry }));

describe('instrumentation', () => {
  it('starts Sentry on the server with the environment', async () => {
    const { register } = await import('./instrumentation');

    register();

    expect(startServerSentry).toHaveBeenCalledWith(expect.objectContaining({ captureRequestError }), process.env);
  });

  it("hands Next's request errors to Sentry", async () => {
    const { onRequestError } = await import('./instrumentation');

    expect(onRequestError).toBe(captureRequestError);
  });
});
