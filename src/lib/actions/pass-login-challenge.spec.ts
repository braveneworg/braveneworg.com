import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { LOGIN_CHALLENGE_COOKIE, LOGIN_CHALLENGE_TTL_SECONDS } from '@/lib/login-challenge';
import { TurnstileService } from '@/lib/services/TurnstileService';

import { passLoginChallenge } from './pass-login-challenge';

vi.mock('@/lib/services/TurnstileService', () => ({ TurnstileService: { verify: vi.fn() } }));

const setCookie = vi.fn();

const form = (widgetResponse?: string): FormData => {
  const data = new FormData();
  if (widgetResponse !== undefined) {
    data.append('turnstileToken', widgetResponse);
  }
  return data;
};

describe('passLoginChallenge', () => {
  beforeEach(() => {
    vi.stubEnv('PAYLOAD_SECRET', 'test-secret');
    vi.mocked(headers).mockResolvedValue(new Headers({ 'x-forwarded-for': '203.0.113.7' }));
    vi.mocked(cookies).mockResolvedValue({ set: setCookie } as unknown as Awaited<ReturnType<typeof cookies>>);
    vi.mocked(TurnstileService.verify).mockResolvedValue(true);
  });

  it('checks the token with Cloudflare, with the visitor address', async () => {
    await passLoginChallenge(form('token-from-widget'));

    expect(TurnstileService.verify).toHaveBeenCalledWith('token-from-widget', '203.0.113.7');
  });

  it('sets a signed, short-lived, httpOnly pass and goes to the admin login', async () => {
    await passLoginChallenge(form('token-from-widget'));

    expect([setCookie.mock.calls[0]?.[0], vi.mocked(redirect).mock.calls[0]?.[0]]).toEqual([
      expect.objectContaining({
        name: LOGIN_CHALLENGE_COOKIE,
        value: expect.stringMatching(/^\d+\.[a-f0-9]{64}$/),
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: LOGIN_CHALLENGE_TTL_SECONDS,
      }),
      '/admin/login',
    ]);
  });

  it('marks the pass secure in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    await passLoginChallenge(form('token-from-widget'));

    expect(setCookie.mock.calls[0]?.[0]).toMatchObject({ secure: true });
  });

  it('goes to the failed page when Cloudflare rejects the token, setting nothing', async () => {
    vi.mocked(TurnstileService.verify).mockResolvedValue(false);

    await passLoginChallenge(form('stale'));

    expect([setCookie.mock.calls, vi.mocked(redirect).mock.calls[0]?.[0]]).toEqual([[], '/login-challenge/failed']);
  });

  it('goes to the failed page without asking Cloudflare when there is no token', async () => {
    await passLoginChallenge(form());

    expect([vi.mocked(TurnstileService.verify).mock.calls.length, vi.mocked(redirect).mock.calls[0]?.[0]]).toEqual([
      0,
      '/login-challenge/failed',
    ]);
  });

  it('goes to the failed page when no pass can be signed', async () => {
    vi.stubEnv('PAYLOAD_SECRET', '');

    await passLoginChallenge(form('token-from-widget'));

    expect([setCookie.mock.calls, vi.mocked(redirect).mock.calls[0]?.[0]]).toEqual([[], '/login-challenge/failed']);
  });

  it('treats a verification that throws as a failure', async () => {
    vi.mocked(TurnstileService.verify).mockRejectedValue(new Error('network'));

    await passLoginChallenge(form('token-from-widget'));

    expect(vi.mocked(redirect).mock.calls[0]?.[0]).toBe('/login-challenge/failed');
  });
});
