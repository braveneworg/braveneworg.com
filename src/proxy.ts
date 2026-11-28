/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { type NextRequest, NextResponse } from 'next/server';

import { blobOrigin } from '@/lib/blob-origin';
import { blobToken } from '@/lib/blob-token';
import { googleAnalyticsId } from '@/lib/google-analytics';
import { guardAdminLoginPage, LOGIN_CHALLENGE_FAILED_PATH } from '@/lib/login-challenge';
import { ADMIN_CSP, BASE_SECURITY_HEADERS, buildCsp, NONCE_HEADER, usesStrictPolicy } from '@/lib/security-headers';
import { sentryDsn, sentryIngestOrigin } from '@/lib/sentry';

const withBaseHeaders = (response: NextResponse): NextResponse => {
  Object.entries(BASE_SECURITY_HEADERS).forEach(([name, value]) => response.headers.set(name, value));
  return response;
};

/**
 * The admin's login page stays behind its challenge (the login itself is
 * judged in Payload, by `requireLoginChallenge`), then a fresh nonce and a strict
 * CSP for every page request, following `02-guides/content-security-policy.md`.
 * Next.js reads the policy from the request headers and nonces its own
 * scripts; the layout and pages read `x-nonce` for the scripts they render.
 * `/admin` and `/api` get the baseline headers and a framing rule only.
 */
export const proxy = (request: NextRequest): NextResponse => {
  const guarded = guardAdminLoginPage(request);

  if (guarded) {
    return withBaseHeaders(guarded);
  }

  const { pathname } = request.nextUrl;

  if (!usesStrictPolicy(pathname)) {
    const response = NextResponse.next();
    response.headers.set('Content-Security-Policy', ADMIN_CSP);
    return withBaseHeaders(response);
  }

  const dsn = sentryDsn(process.env.NEXT_PUBLIC_SENTRY_DSN);
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = buildCsp({
    nonce,
    isDev: process.env.NODE_ENV === 'development',
    mediaHost: blobOrigin(blobToken(process.env)),
    framesYouTube: pathname === LOGIN_CHALLENGE_FAILED_PATH,
    googleAnalytics: googleAnalyticsId() !== undefined,
    sentryIngest: dsn === undefined ? undefined : sentryIngestOrigin(dsn),
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(NONCE_HEADER, nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);

  return withBaseHeaders(response);
};

export const config = {
  matcher: [
    {
      // Static files and image optimisation need no policy; link prefetches
      // skip the proxy as the CSP guide recommends.
      source: '/((?!_next/static|_next/image|favicon.ico).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
