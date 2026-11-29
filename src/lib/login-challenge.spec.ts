/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { NextRequest, NextResponse } from 'next/server';

import { TurnstileService } from '@/lib/services/TurnstileService';

import {
  ADMIN_LOGIN_PATH,
  guardAdminLoginPage,
  hasPassedLoginChallenge,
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

describe('hasPassedLoginChallenge', () => {
  beforeEach(() => {
    vi.stubEnv('PAYLOAD_SECRET', 'test-secret');
    vi.mocked(TurnstileService.verifySubmission).mockResolvedValue(false);
  });

  it('is true for a request that holds the pass', async () => {
    const pass = issueLoginPass() ?? '';

    expect(await hasPassedLoginChallenge(new Headers({ cookie: `${LOGIN_CHALLENGE_COOKIE}=${pass}` }))).toBe(true);
  });

  it('finds the pass among other cookies', async () => {
    const pass = issueLoginPass() ?? '';
    const cookie = `payload-token=abc; ${LOGIN_CHALLENGE_COOKIE}=${pass}; theme=dark`;

    expect(await hasPassedLoginChallenge(new Headers({ cookie }))).toBe(true);
  });

  // A Turnstile token can be redeemed once; the pass already stands for one.
  it('never spends a Turnstile token on a request that holds the pass', async () => {
    const pass = issueLoginPass() ?? '';

    await hasPassedLoginChallenge(
      new Headers({ cookie: `${LOGIN_CHALLENGE_COOKIE}=${pass}`, [TURNSTILE_TOKEN_HEADER]: 'token' })
    );

    expect(TurnstileService.verifySubmission).not.toHaveBeenCalled();
  });

  // Automation (the e2e run) has no browser session; it sends a token instead.
  it('is true for a Turnstile token Cloudflare accepts, checked against the caller', async () => {
    vi.mocked(TurnstileService.verifySubmission).mockResolvedValue(true);

    const passed = await hasPassedLoginChallenge(
      new Headers({ [TURNSTILE_TOKEN_HEADER]: 'token', 'x-forwarded-for': '203.0.113.7' })
    );

    const [token, requestHeaders] = vi.mocked(TurnstileService.verifySubmission).mock.calls[0] ?? [];

    expect([passed, token, requestHeaders?.get('x-forwarded-for')]).toEqual([true, 'token', '203.0.113.7']);
  });

  it('is false for a token Cloudflare rejects', async () => {
    expect(await hasPassedLoginChallenge(new Headers({ [TURNSTILE_TOKEN_HEADER]: 'stale' }))).toBe(false);
  });

  it('is false for a pass that was not issued here', async () => {
    expect(
      await hasPassedLoginChallenge(new Headers({ cookie: `${LOGIN_CHALLENGE_COOKIE}=1.${'a'.repeat(64)}` }))
    ).toBe(false);
  });

  it('is false with neither', async () => {
    expect(await hasPassedLoginChallenge(new Headers())).toBe(false);
  });
});

describe('guardAdminLoginPage', () => {
  beforeEach(() => {
    vi.stubEnv('PAYLOAD_SECRET', 'test-secret');
  });

  it('sends the login page to the challenge without a pass', () => {
    const response = guardAdminLoginPage(request(ADMIN_LOGIN_PATH)) as unknown as Response;

    expect(response.headers.get('location')).toBe(`http://localhost:5120${LOGIN_CHALLENGE_PATH}`);
  });

  it('lets the login page through with a pass', () => {
    const pass = issueLoginPass() ?? '';

    expect(
      guardAdminLoginPage(request(ADMIN_LOGIN_PATH, { headers: { cookie: `${LOGIN_CHALLENGE_COOKIE}=${pass}` } }))
    ).toBeNull();
  });

  // The login itself is judged where every route to it ends: the Users
  // collection's `requireLoginChallenge` hook.
  it.each([
    ['POST', '/api/users/login'],
    ['POST', '/api/graphql'],
    ['POST', '/api/users/me'],
    ['GET', '/admin'],
    ['GET', '/admin/collections/pages'],
    ['GET', '/'],
  ])('leaves %s %s alone', (method, path) => {
    expect(guardAdminLoginPage(request(path, { method }))).toBeNull();
  });

  it('redirects with a real redirect response', () => {
    guardAdminLoginPage(request(ADMIN_LOGIN_PATH));

    expect(NextResponse.redirect).toHaveBeenCalledOnce();
  });
});
