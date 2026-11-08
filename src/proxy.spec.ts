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

  it('refuses the login request without a pass', async () => {
    const response = (await run('/api/users/login', { method: 'POST' })) as unknown as { status: number };

    expect(response.status).toBe(403);
  });

  it('lets the login request through with a Turnstile token Cloudflare accepts', async () => {
    vi.mocked(TurnstileService.verifySubmission).mockResolvedValue(true);

    const { headers } = await run('/api/users/login', { method: 'POST', headers: { 'x-turnstile-token': 'token' } });

    expect(headers.get('content-security-policy')).toBe("frame-ancestors 'self'");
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
