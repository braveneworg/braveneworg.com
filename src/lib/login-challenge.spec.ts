import { NextRequest, NextResponse } from 'next/server';

import { TurnstileService } from '@/lib/services/TurnstileService';

import {
  ADMIN_LOGIN_API_PATH,
  ADMIN_LOGIN_PATH,
  guardAdminLogin,
  issueLoginPass,
  isValidLoginPass,
  LOGIN_CHALLENGE_COOKIE,
  LOGIN_CHALLENGE_PATH,
  LOGIN_CHALLENGE_TTL_SECONDS,
  TURNSTILE_TOKEN_HEADER,
} from './login-challenge';

vi.mock('@/lib/services/TurnstileService', () => ({ TurnstileService: { verifySubmission: vi.fn() } }));

const NOW = 1_762_560_000_000;

type RequestInitFor = ConstructorParameters<typeof NextRequest>[1];

const request = (path: string, init: RequestInitFor = {}): NextRequest =>
  new NextRequest(`http://localhost:5120${path}`, init);

describe('issueLoginPass', () => {
  beforeEach(() => {
    vi.stubEnv('PAYLOAD_SECRET', 'test-secret');
  });

  it('is the expiry and a signature', () => {
    expect(issueLoginPass(NOW)?.split('.')).toEqual([
      String(NOW + LOGIN_CHALLENGE_TTL_SECONDS * 1000),
      expect.stringMatching(/^[a-f0-9]{64}$/),
    ]);
  });

  it('issues nothing without a secret to sign with', () => {
    vi.stubEnv('PAYLOAD_SECRET', '');

    expect(issueLoginPass(NOW)).toBeNull();
  });
});

describe('isValidLoginPass', () => {
  beforeEach(() => {
    vi.stubEnv('PAYLOAD_SECRET', 'test-secret');
  });

  it('accepts a pass it issued, until it expires', () => {
    const pass = issueLoginPass(NOW) ?? '';

    expect([
      isValidLoginPass(pass, NOW),
      isValidLoginPass(pass, NOW + LOGIN_CHALLENGE_TTL_SECONDS * 1000 - 1),
      isValidLoginPass(pass, NOW + LOGIN_CHALLENGE_TTL_SECONDS * 1000),
    ]).toEqual([true, true, false]);
  });

  it('refuses a pass signed with another secret', () => {
    const pass = issueLoginPass(NOW) ?? '';
    vi.stubEnv('PAYLOAD_SECRET', 'another-secret');

    expect(isValidLoginPass(pass, NOW)).toBe(false);
  });

  it('refuses a pass whose expiry was moved', () => {
    const [, signature] = (issueLoginPass(NOW) ?? '').split('.');

    expect(isValidLoginPass(`${NOW + 86_400_000}.${signature}`, NOW)).toBe(false);
  });

  it.each([undefined, '', 'nonsense', '123.', '.abc', 'abc.def'])('refuses %j', (value) => {
    expect(isValidLoginPass(value, NOW)).toBe(false);
  });

  it('refuses everything when the secret is unset', () => {
    const pass = issueLoginPass(NOW) ?? '';
    vi.stubEnv('PAYLOAD_SECRET', '');

    expect(isValidLoginPass(pass, NOW)).toBe(false);
  });
});

describe('guardAdminLogin', () => {
  beforeEach(() => {
    vi.stubEnv('PAYLOAD_SECRET', 'test-secret');
    vi.mocked(TurnstileService.verifySubmission).mockResolvedValue(false);
  });

  it('sends the login page to the challenge without a pass', async () => {
    const response = (await guardAdminLogin(request(ADMIN_LOGIN_PATH))) as unknown as Response;

    expect(response.headers.get('location')).toBe(`http://localhost:5120${LOGIN_CHALLENGE_PATH}`);
  });

  it('lets the login page through with a pass', async () => {
    const pass = issueLoginPass() ?? '';

    expect(
      await guardAdminLogin(request(ADMIN_LOGIN_PATH, { headers: { cookie: `${LOGIN_CHALLENGE_COOKIE}=${pass}` } }))
    ).toBeNull();
  });

  it('finds the pass among other cookies', async () => {
    const pass = issueLoginPass() ?? '';
    const cookie = `payload-token=abc; ${LOGIN_CHALLENGE_COOKIE}=${pass}; theme=dark`;

    expect(await guardAdminLogin(request(ADMIN_LOGIN_PATH, { headers: { cookie } }))).toBeNull();
  });

  it('refuses a login request without a pass, in the shape the admin form shows', async () => {
    const response = (await guardAdminLogin(request(ADMIN_LOGIN_API_PATH, { method: 'POST' }))) as unknown as {
      status: number;
      json: () => Promise<unknown>;
    };

    expect([response.status, await response.json()]).toEqual([
      403,
      { errors: [{ message: 'Complete the login challenge at /login-challenge first.' }] },
    ]);
  });

  it('lets a login request through with a pass', async () => {
    const pass = issueLoginPass() ?? '';

    expect(
      await guardAdminLogin(
        request(ADMIN_LOGIN_API_PATH, { method: 'POST', headers: { cookie: `${LOGIN_CHALLENGE_COOKIE}=${pass}` } })
      )
    ).toBeNull();
  });

  // Automation (the e2e run) has no browser session; it sends a token instead.
  it('lets a login request through with a Turnstile token Cloudflare accepts', async () => {
    vi.mocked(TurnstileService.verifySubmission).mockResolvedValue(true);

    const response = await guardAdminLogin(
      request(ADMIN_LOGIN_API_PATH, {
        method: 'POST',
        headers: { [TURNSTILE_TOKEN_HEADER]: 'token', 'x-forwarded-for': '203.0.113.7' },
      })
    );

    const [token, requestHeaders] = vi.mocked(TurnstileService.verifySubmission).mock.calls[0] ?? [];

    expect([response, token, requestHeaders?.get('x-forwarded-for')]).toEqual([null, 'token', '203.0.113.7']);
  });

  it('refuses a login request whose token Cloudflare rejects', async () => {
    const response = (await guardAdminLogin(
      request(ADMIN_LOGIN_API_PATH, { method: 'POST', headers: { [TURNSTILE_TOKEN_HEADER]: 'stale' } })
    )) as unknown as { status: number };

    expect(response.status).toBe(403);
  });

  it.each([
    ['GET', ADMIN_LOGIN_API_PATH],
    ['POST', '/api/users/me'],
    ['GET', '/admin'],
    ['GET', '/admin/collections/pages'],
    ['GET', '/'],
  ])('leaves %s %s alone', async (method, path) => {
    expect(await guardAdminLogin(request(path, { method }))).toBeNull();
  });

  it('never calls Cloudflare for a request that is not a login', async () => {
    await guardAdminLogin(request('/api/users/me', { method: 'POST', headers: { [TURNSTILE_TOKEN_HEADER]: 'token' } }));

    expect(TurnstileService.verifySubmission).not.toHaveBeenCalled();
  });

  it('redirects with a real redirect response', async () => {
    await guardAdminLogin(request(ADMIN_LOGIN_PATH));

    expect(NextResponse.redirect).toHaveBeenCalledOnce();
  });
});
