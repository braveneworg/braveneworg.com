/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { NextRequest, NextResponse } from 'next/server';

import { issueLoginPass, LOGIN_CHALLENGE_COOKIE } from '@/lib/login-challenge';
import { NONCE_HEADER } from '@/lib/security-headers';
import { TurnstileService } from '@/lib/services/TurnstileService';

import { config, proxy } from './proxy';

vi.mock('@/lib/services/TurnstileService', () => ({ TurnstileService: { verifySubmission: vi.fn() } }));

interface NextInit {
  request?: { headers?: Headers };
}

let forwarded: Headers | undefined;

const run = async (path: string, init: ConstructorParameters<typeof NextRequest>[1] = {}): Promise<Response> => {
  forwarded = undefined;
  vi.mocked(NextResponse.next).mockImplementation(((nextInit?: NextInit) => {
    forwarded = nextInit?.request?.headers;
    return new Response(null);
  }) as unknown as typeof NextResponse.next);

  return (await proxy(new NextRequest(`http://localhost:5120${path}`, init))) as unknown as Response;
};

describe('proxy', () => {
  beforeEach(() => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    vi.stubEnv('PREVIEW_BLOB_READ_WRITE_TOKEN', 'vercel_blob_rw_store1_placeholder');
    vi.stubEnv('PAYLOAD_SECRET', 'test-secret');
    // Off unless a test turns it on: the CI job sets a placeholder ID for the e2e build.
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', '');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', '');
    vi.mocked(TurnstileService.verifySubmission).mockResolvedValue(false);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('sends a strict CSP with a nonce on site pages', async () => {
    expect((await run('/')).headers.get('content-security-policy')).toMatch(
      /script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/
    );
  });

  it('makes a fresh nonce for every request', async () => {
    const first = (await run('/')).headers.get('content-security-policy');
    const second = (await run('/')).headers.get('content-security-policy');

    expect(first).not.toBe(second);
  });

  it('hands the nonce and the policy to the render, so Next.js can nonce its own scripts', async () => {
    const csp = (await run('/services')).headers.get('content-security-policy') ?? '';

    expect({
      policy: forwarded?.get('content-security-policy'),
      nonceInPolicy: csp.includes(`'nonce-${forwarded?.get(NONCE_HEADER)}'`),
    }).toEqual({ policy: csp, nonceInPolicy: true });
  });

  it('allows the Blob store behind the token for images', async () => {
    expect((await run('/')).headers.get('content-security-policy')).toContain(
      "img-src 'self' data: https://store1.public.blob.vercel-storage.com;"
    );
  });

  // Without a token uploads stay on disk and are served from the site itself.
  it('allows only the site and data URIs for images without a token', async () => {
    vi.stubEnv('PREVIEW_BLOB_READ_WRITE_TOKEN', '');

    expect((await run('/')).headers.get('content-security-policy')).toContain("img-src 'self' data:;");
  });

  it('names no Google host while Google Analytics is off', async () => {
    expect((await run('/')).headers.get('content-security-policy')).not.toContain('google');
  });

  it('allows the Google tag and its measurements once a measurement ID is set', async () => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'G-AB12CD34EF');

    const csp = (await run('/')).headers.get('content-security-policy') ?? '';

    expect([
      /script-src [^;]* https:\/\/www\.googletagmanager\.com;/.test(csp),
      /connect-src [^;]* https:\/\/\*\.google-analytics\.com /.test(csp),
    ]).toEqual([true, true]);
  });

  // The ID goes into a script address, so a value that is not one turns nothing on.
  it('names no Google host for a value that is not a measurement ID', async () => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'GTM-ABC123');

    expect((await run('/')).headers.get('content-security-policy')).not.toContain('google');
  });

  it('names no Sentry host while Sentry is off', async () => {
    expect((await run('/')).headers.get('content-security-policy')).not.toContain('sentry');
  });

  it("allows Sentry's ingest host, not the DSN's key, once a DSN is set", async () => {
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://abc123@o4501234.ingest.us.sentry.io/4507654321');

    const csp = (await run('/')).headers.get('content-security-policy') ?? '';

    expect([/connect-src [^;]* https:\/\/o4501234\.ingest\.us\.sentry\.io;/.test(csp), csp.includes('abc123')]).toEqual(
      [true, false]
    );
  });

  it('frames YouTube on the failed login challenge only', async () => {
    expect([
      (await run('/login-challenge/failed')).headers.get('content-security-policy'),
      (await run('/login-challenge')).headers.get('content-security-policy'),
    ]).toEqual([
      expect.stringContaining(
        'frame-src https://challenges.cloudflare.com https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com https://www.youtube-nocookie.com;'
      ),
      expect.stringContaining(
        'frame-src https://challenges.cloudflare.com https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com;'
      ),
    ]);
  });

  it.each(['/', '/admin', '/api/users/me'])('sets the baseline security headers on %s', async (path) => {
    const { headers } = await run(path);

    expect({
      hsts: headers.get('strict-transport-security'),
      nosniff: headers.get('x-content-type-options'),
      referrer: headers.get('referrer-policy'),
      permissions: headers.get('permissions-policy'),
    }).toEqual({
      hsts: 'max-age=63072000',
      nosniff: 'nosniff',
      referrer: 'strict-origin-when-cross-origin',
      permissions: 'camera=(), microphone=(), geolocation=(), payment=(self "https://js.stripe.com"), usb=()',
    });
  });

  it.each(['/admin', '/admin/collections/pages', '/api/graphql'])(
    'leaves the strict policy off %s, keeping only the framing rule',
    async (path) => {
      expect({
        csp: (await run(path)).headers.get('content-security-policy'),
        nonce: forwarded?.get(NONCE_HEADER),
      }).toEqual({
        csp: "frame-ancestors 'self'",
        nonce: undefined,
      });
    }
  );

  // The admin's Live Preview pane frames site pages from the same origin.
  it('lets the admin, and only the site itself, frame a page', async () => {
    expect((await run('/')).headers.get('content-security-policy')).toContain("frame-ancestors 'self'");
  });
});

describe('proxy, the admin login challenge', () => {
  beforeEach(() => {
    vi.stubEnv('PAYLOAD_SECRET', 'test-secret');
    vi.mocked(TurnstileService.verifySubmission).mockResolvedValue(false);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('sends the login page to the challenge without a pass, with the baseline headers', async () => {
    const { headers } = await run('/admin/login');

    expect([headers.get('location'), headers.get('x-content-type-options')]).toEqual([
      'http://localhost:5120/login-challenge',
      'nosniff',
    ]);
  });

  it('serves the login page as admin once the pass is held', async () => {
    const pass = issueLoginPass() ?? '';
    const { headers } = await run('/admin/login', { headers: { cookie: `${LOGIN_CHALLENGE_COOKIE}=${pass}` } });

    expect([headers.get('location'), headers.get('content-security-policy')]).toEqual([null, "frame-ancestors 'self'"]);
  });

  // Payload judges the login itself, by every route to it: REST and GraphQL
  // alike (`requireLoginChallenge` on the Users collection).
  it.each(['/api/users/login', '/api/graphql'])('hands a login through %s on to Payload', async (path) => {
    const response = await run(path, { method: 'POST' });

    expect([response.status, response.headers.get('content-security-policy')]).toEqual([200, "frame-ancestors 'self'"]);
  });

  // A token can be redeemed once, and it is Payload's to redeem.
  it('never spends a Turnstile token itself', async () => {
    await run('/api/users/login', { method: 'POST', headers: { 'x-turnstile-token': 'token' } });

    expect(TurnstileService.verifySubmission).not.toHaveBeenCalled();
  });
});

describe('proxy config', () => {
  it('skips static assets, image optimisation and link prefetches', () => {
    expect(config.matcher).toEqual([
      {
        source: '/((?!_next/static|_next/image|favicon.ico).*)',
        missing: [
          { type: 'header', key: 'next-router-prefetch' },
          { type: 'header', key: 'purpose', value: 'prefetch' },
        ],
      },
    ]);
  });
});
