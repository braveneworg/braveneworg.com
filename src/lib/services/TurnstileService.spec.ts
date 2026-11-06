import { TURNSTILE_VERIFY_URL, TurnstileService } from './TurnstileService';

const fetchMock = vi.fn();

const respond = (body: object, ok = true): void => {
  fetchMock.mockResolvedValueOnce({ ok, json: async () => body });
};

describe('TurnstileService.verify', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'turnstile-test-secret');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('accepts a token Cloudflare confirms', async () => {
    respond({ success: true });

    expect(await TurnstileService.verify('token', '203.0.113.7')).toBe(true);
  });

  it('sends the secret, the token and the visitor IP to siteverify', async () => {
    respond({ success: true });

    await TurnstileService.verify('token', '203.0.113.7');

    const [url, init] = fetchMock.mock.calls[0] ?? [];

    expect({ url, method: init.method, body: Object.fromEntries(init.body as URLSearchParams) }).toEqual({
      url: TURNSTILE_VERIFY_URL,
      method: 'POST',
      body: { secret: 'turnstile-test-secret', response: 'token', remoteip: '203.0.113.7' },
    });
  });

  it('rejects a token Cloudflare does not confirm', async () => {
    respond({ success: false, 'error-codes': ['invalid-input-response'] });

    expect(await TurnstileService.verify('token', '203.0.113.7')).toBe(false);
  });

  it('fails closed when Cloudflare answers with an error status', async () => {
    respond({}, false);

    expect(await TurnstileService.verify('token', '203.0.113.7')).toBe(false);
  });

  it('fails closed when Cloudflare cannot be reached', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network down'));

    expect(await TurnstileService.verify('token', '203.0.113.7')).toBe(false);
  });

  it('fails closed, without calling out, when no secret is configured', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', undefined);

    expect({
      verified: await TurnstileService.verify('token', '203.0.113.7'),
      calls: fetchMock.mock.calls.length,
    }).toEqual({ verified: false, calls: 0 });
  });

  it('leaves out an unknown visitor IP', async () => {
    respond({ success: true });

    await TurnstileService.verify('token', 'unknown');

    expect(Object.fromEntries(fetchMock.mock.calls[0]?.[1].body as URLSearchParams)).not.toHaveProperty('remoteip');
  });
});
