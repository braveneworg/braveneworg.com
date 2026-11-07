import { NextRequest, NextResponse } from 'next/server';

import { NONCE_HEADER } from '@/lib/security-headers';

import { config, proxy } from './proxy';

interface NextInit {
  request?: { headers?: Headers };
}

let forwarded: Headers | undefined;

const run = (path: string): Response => {
  forwarded = undefined;
  vi.mocked(NextResponse.next).mockImplementation(((init?: NextInit) => {
    forwarded = init?.request?.headers;
    return new Response(null);
  }) as unknown as typeof NextResponse.next);

  return proxy(new NextRequest(`http://localhost:5120${path}`)) as unknown as Response;
};

describe('proxy', () => {
  beforeEach(() => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    vi.stubEnv('PREVIEW_BLOB_READ_WRITE_TOKEN', 'vercel_blob_rw_store1_placeholder');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('sends a strict CSP with a nonce on site pages', () => {
    expect(run('/').headers.get('content-security-policy')).toMatch(
      /script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/
    );
  });

  it('makes a fresh nonce for every request', () => {
    const first = run('/').headers.get('content-security-policy');
    const second = run('/').headers.get('content-security-policy');

    expect(first).not.toBe(second);
  });

  it('hands the nonce and the policy to the render, so Next.js can nonce its own scripts', () => {
    const csp = run('/services').headers.get('content-security-policy') ?? '';

    expect({
      policy: forwarded?.get('content-security-policy'),
      nonceInPolicy: csp.includes(`'nonce-${forwarded?.get(NONCE_HEADER)}'`),
    }).toEqual({ policy: csp, nonceInPolicy: true });
  });

  it('allows the Blob store behind the token for images', () => {
    expect(run('/').headers.get('content-security-policy')).toContain(
      "img-src 'self' data: https://store1.public.blob.vercel-storage.com;"
    );
  });

  // Without a token uploads stay on disk and are served from the site itself.
  it('allows only the site and data URIs for images without a token', () => {
    vi.stubEnv('PREVIEW_BLOB_READ_WRITE_TOKEN', '');

    expect(run('/').headers.get('content-security-policy')).toContain("img-src 'self' data:;");
  });

  it.each(['/', '/admin', '/api/users/me'])('sets the baseline security headers on %s', (path) => {
    const { headers } = run(path);

    expect({
      hsts: headers.get('strict-transport-security'),
      nosniff: headers.get('x-content-type-options'),
      referrer: headers.get('referrer-policy'),
      permissions: headers.get('permissions-policy'),
    }).toEqual({
      hsts: 'max-age=63072000',
      nosniff: 'nosniff',
      referrer: 'strict-origin-when-cross-origin',
      permissions: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    });
  });

  it.each(['/admin', '/admin/collections/pages', '/api/graphql'])(
    'leaves the strict policy off %s, keeping only the framing rule',
    (path) => {
      expect({ csp: run(path).headers.get('content-security-policy'), nonce: forwarded?.get(NONCE_HEADER) }).toEqual({
        csp: "frame-ancestors 'self'",
        nonce: undefined,
      });
    }
  );

  // The admin's Live Preview pane frames site pages from the same origin.
  it('lets the admin, and only the site itself, frame a page', () => {
    expect(run('/').headers.get('content-security-policy')).toContain("frame-ancestors 'self'");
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
