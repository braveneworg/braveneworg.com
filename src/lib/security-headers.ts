/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { GOOGLE_ANALYTICS_HOSTS, GOOGLE_HOSTS, GOOGLE_TAG_HOST } from '@/lib/google-analytics';
import { TURNSTILE_HOST } from '@/lib/turnstile';

/** The request header the proxy carries the CSP nonce in. */
export const NONCE_HEADER = 'x-nonce';

const TURNSTILE = TURNSTILE_HOST;
/**
 * Stripe.js and its Embedded Checkout frames, per Stripe's security guide:
 * scripts and frames from `js.stripe.com` (the wildcard lets Stripe.js start
 * frames on sibling origins), frames from `hooks.stripe.com` for 3-D Secure,
 * and API calls to `api.stripe.com`.
 */
const STRIPE_JS = 'https://js.stripe.com';
const STRIPE_JS_ANY = 'https://*.js.stripe.com';
const STRIPE_HOOKS = 'https://hooks.stripe.com';
const STRIPE_API = 'https://api.stripe.com';
const VERCEL_VITALS = 'https://vitals.vercel-insights.com';
const YOUTUBE = 'https://www.youtube-nocookie.com';

/**
 * Sent on every response, the admin and API included. HSTS covers this host
 * only: `includeSubDomains` and `preload` bind every subdomain to HTTPS for
 * years, so add them only once each one is confirmed to serve HTTPS. The
 * Payment Request API is allowed for the site and Stripe's frames, which is
 * what lets Apple Pay and Google Pay appear in Embedded Checkout.
 */
export const BASE_SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=63072000',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': `camera=(), microphone=(), geolocation=(), payment=(self "${STRIPE_JS}"), usb=()`,
} as const;

/**
 * The admin and API keep Payload's own scripts, so they get no script policy,
 * only protection from being framed by another site (clickjacking).
 */
export const ADMIN_CSP = "frame-ancestors 'self'";

interface CspOptions {
  nonce: string;
  /** React uses `eval` in development to rebuild server error stacks; never in production. */
  isDev: boolean;
  /**
   * The media store's origin, when uploads live off-site. Rich text renders
   * uploads as plain `<img>`, outside `next/image`, so this is what lets them load.
   */
  mediaHost?: string;
  /** The one page that embeds the YouTube player (`/login-challenge/failed`); nowhere else may frame it. */
  framesYouTube?: boolean;
  /**
   * The owner has set a measurement ID. Only then does the policy name
   * Google: the tag's host for scripts, and the hosts it measures through.
   */
  googleAnalytics?: boolean;
  /**
   * The origin Sentry's browser SDK sends errors to, once the owner has set a
   * DSN (`sentryIngestOrigin` in `sentry.ts`). With it, the policy also lets
   * Session Replay start the compression worker it builds from a blob URL.
   */
  sentryIngest?: string;
}

/** Where a page may send requests: the site, Turnstile, Stripe, Vercel Analytics, and Google and Sentry once on. */
const connectSrc = ({ googleAnalytics, sentryIngest }: Pick<CspOptions, 'googleAnalytics' | 'sentryIngest'>): string =>
  [
    "connect-src 'self'",
    TURNSTILE,
    STRIPE_API,
    VERCEL_VITALS,
    ...(googleAnalytics ? [GOOGLE_TAG_HOST, GOOGLE_ANALYTICS_HOSTS, GOOGLE_HOSTS] : []),
    ...(sentryIngest ? [sentryIngest] : []),
  ].join(' ');

/**
 * The site's Content-Security-Policy. Scripts run only with this request's
 * nonce, or when a nonced script loads them (`'strict-dynamic'`): Next.js's
 * own scripts, Turnstile, Stripe.js, Vercel Analytics and the Google tag; Sentry's
 * browser SDK is a chunk of the site's own. The
 * hosts listed beside `'strict-dynamic'` are for browsers that do not
 * understand it. The Google hosts are the ones its CSP guide lists for
 * Google Analytics without any Ads features (see `google-analytics.ts`).
 */
export const buildCsp = ({
  nonce,
  isDev,
  mediaHost,
  framesYouTube = false,
  googleAnalytics = false,
  sentryIngest,
}: CspOptions): string =>
  [
    "default-src 'self'",
    [
      "script-src 'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      TURNSTILE,
      STRIPE_JS,
      STRIPE_JS_ANY,
      ...(googleAnalytics ? [GOOGLE_TAG_HOST] : []),
      ...(isDev ? ["'unsafe-eval'"] : []),
    ].join(' '),
    ['frame-src', TURNSTILE, STRIPE_JS, STRIPE_JS_ANY, STRIPE_HOOKS, ...(framesYouTube ? [YOUTUBE] : [])].join(' '),
    [
      "img-src 'self' data:",
      ...(mediaHost ? [mediaHost] : []),
      ...(googleAnalytics ? [GOOGLE_TAG_HOST, GOOGLE_ANALYTICS_HOSTS] : []),
    ].join(' '),
    connectSrc({ googleAnalytics, sentryIngest }),
    ...(sentryIngest ? ["worker-src 'self' blob:"] : []),
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    // Nothing on the site uses `<object>` or `<embed>`; left out, they would
    // fall back to `default-src` and load anything the site itself serves.
    "object-src 'none'",
    // 'self', not 'none': the admin's Live Preview pane frames site pages
    // from the same origin. No other site may frame them.
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

const PAYLOAD_PATHS = /^\/(admin|api)(\/|$)/;

/**
 * Payload's admin and its REST and GraphQL API load their own scripts without
 * the site's nonce, so the strict policy covers everything but them.
 */
export const usesStrictPolicy = (pathname: string): boolean => !PAYLOAD_PATHS.test(pathname);
