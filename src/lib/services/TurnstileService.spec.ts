/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { TURNSTILE_VERIFY_URL } from '@/lib/turnstile';

import { TurnstileService } from './TurnstileService';

const fetchMock = vi.fn();

const respond = (body: object, ok = true): void => {
  fetchMock.mockResolvedValueOnce({ ok, json: async () => body });
};

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('TURNSTILE_SECRET_KEY', 'turnstile-test-secret');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('TurnstileService.verify', () => {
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

// The one way every caller (the lead gate, the login guard, the challenge
// action) asks about a submission: the token it carried and the request it
// came in on. The visitor's address is read from the request here, so no
// caller needs to know which header the hosting proxy uses.
describe('TurnstileService.verifySubmission', () => {
  const fromVisitor = new Headers({ 'x-forwarded-for': '203.0.113.7' });

  it('verifies the token with the visitor address from the request', async () => {
    respond({ success: true });

    expect({
      verified: await TurnstileService.verifySubmission('token', fromVisitor),
      body: Object.fromEntries(fetchMock.mock.calls[0]?.[1].body as URLSearchParams),
    }).toEqual({
      verified: true,
      body: { secret: 'turnstile-test-secret', response: 'token', remoteip: '203.0.113.7' },
    });
  });

  it.each([undefined, '', '   '])('is "no" without calling Cloudflare when the token is %j', async (token) => {
    expect({
      verified: await TurnstileService.verifySubmission(token, fromVisitor),
      calls: fetchMock.mock.calls.length,
    }).toEqual({ verified: false, calls: 0 });
  });

  it('is "no" when the call to Cloudflare throws before it is made', async () => {
    fetchMock.mockImplementationOnce(() => {
      throw new Error('fetch is not a function');
    });

    expect(await TurnstileService.verifySubmission('token', fromVisitor)).toBe(false);
  });
});
