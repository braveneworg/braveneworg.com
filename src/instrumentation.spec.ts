/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

const { captureRequestError, startServerSentry, reportErrorsTo } = vi.hoisted(() => ({
  captureRequestError: vi.fn(),
  startServerSentry: vi.fn(),
  reportErrorsTo: vi.fn(),
}));

vi.mock('@sentry/nextjs', () => ({ captureRequestError }));
vi.mock('@/lib/server-sentry', () => ({ startServerSentry }));
vi.mock('@/lib/logger', () => ({ reportErrorsTo }));

describe('instrumentation', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('starts Sentry on the server with the environment', async () => {
    const { register } = await import('./instrumentation');

    await register();

    expect(startServerSentry.mock.lastCall?.slice(0, 2)).toEqual([
      expect.objectContaining({ captureRequestError }),
      process.env,
    ]);
  });

  it("hands the logger's error lines to Sentry in Node.js", async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    const { register } = await import('./instrumentation');

    await register();

    expect(startServerSentry).toHaveBeenLastCalledWith(expect.anything(), process.env, reportErrorsTo);
  });

  // winston needs Node's streams, which the edge runtime does not have.
  it('loads no logger in the edge runtime', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'edge');
    const { register } = await import('./instrumentation');

    await register();

    expect(startServerSentry).toHaveBeenLastCalledWith(expect.anything(), process.env, undefined);
  });

  it("hands Next's request errors to Sentry", async () => {
    const { onRequestError } = await import('./instrumentation');

    expect(onRequestError).toBe(captureRequestError);
  });
});
