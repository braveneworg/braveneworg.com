/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { ADMIN_CSP, BASE_SECURITY_HEADERS, buildCsp, usesStrictPolicy } from './security-headers';

const directives = (csp: string): Map<string, string> =>
  new Map(
    csp.split('; ').map((directive) => {
      const [name = '', ...values] = directive.split(' ');
      return [name, values.join(' ')];
    })
  );

describe('buildCsp', () => {
  const csp = directives(
    buildCsp({ nonce: 'abc123', isDev: false, mediaHost: 'https://store1.public.blob.vercel-storage.com' })
  );

  it('allows only nonced scripts, their descendants, Turnstile and Stripe.js', () => {
    expect(csp.get('script-src')).toBe(
      "'self' 'nonce-abc123' 'strict-dynamic' https://challenges.cloudflare.com https://js.stripe.com https://*.js.stripe.com"
    );
  });

  // Embedded Checkout is a Stripe frame; 3-D Secure challenges come from hooks.stripe.com.
  it('frames only Turnstile and Stripe', () => {
    expect(csp.get('frame-src')).toBe(
      'https://challenges.cloudflare.com https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com'
    );
  });

  // Only the failed login challenge embeds the YouTube player.
  it('frames YouTube too, where asked', () => {
    expect(directives(buildCsp({ nonce: 'abc123', isDev: false, framesYouTube: true })).get('frame-src')).toBe(
      'https://challenges.cloudflare.com https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com https://www.youtube-nocookie.com'
    );
  });

  // Rich text renders uploads as plain `<img>`, straight from the media host.
  it('loads images from the site, data URIs and the media host', () => {
    expect(csp.get('img-src')).toBe("'self' data: https://store1.public.blob.vercel-storage.com");
  });

  it('connects only to the site, Turnstile, Stripe and Vercel Analytics', () => {
    expect(csp.get('connect-src')).toBe(
      "'self' https://challenges.cloudflare.com https://api.stripe.com https://vitals.vercel-insights.com"
    );
  });

  it('locks down everything else', () => {
    expect({
      default: csp.get('default-src'),
      style: csp.get('style-src'),
      font: csp.get('font-src'),
      ancestors: csp.get('frame-ancestors'),
      base: csp.get('base-uri'),
      form: csp.get('form-action'),
    }).toEqual({
      default: "'self'",
      style: "'self' 'unsafe-inline'",
      font: "'self'",
      ancestors: "'self'",
      base: "'self'",
      form: "'self'",
    });
  });

  // Without the directive `<object>` and `<embed>` fall back to `default-src 'self'`.
  it('loads no plugin content, not even from the site', () => {
    expect(csp.get('object-src')).toBe("'none'");
  });

  it('never allows eval in production', () => {
    expect(csp.get('script-src')).not.toContain('unsafe-eval');
  });

  // React reconstructs server error stacks with eval in development only.
  it('allows eval in development', () => {
    expect(directives(buildCsp({ nonce: 'abc123', isDev: true })).get('script-src')).toContain("'unsafe-eval'");
  });

  it('leaves the media host out until one is configured', () => {
    expect(directives(buildCsp({ nonce: 'abc123', isDev: false })).get('img-src')).toBe("'self' data:");
  });

  // Off by default: without a measurement ID the policy names no Google host.
  it('names no Google host until Google Analytics is on', () => {
    expect(buildCsp({ nonce: 'abc123', isDev: false })).not.toContain('google');
  });

  // The hosts Google's CSP guide lists for "Google Analytics without any Ads
  // features", added only once the owner has set a measurement ID.
  describe('with Google Analytics on', () => {
    const withAnalytics = directives(
      buildCsp({
        nonce: 'abc123',
        isDev: false,
        mediaHost: 'https://store1.public.blob.vercel-storage.com',
        googleAnalytics: true,
      })
    );

    // The nonced snippet loads the tag under 'strict-dynamic'; the host is
    // for browsers that do not understand it.
    it('names the Google tag host among the scripts', () => {
      expect(withAnalytics.get('script-src')).toBe(
        "'self' 'nonce-abc123' 'strict-dynamic' https://challenges.cloudflare.com https://js.stripe.com https://*.js.stripe.com https://www.googletagmanager.com"
      );
    });

    it('lets the tag send its measurements', () => {
      expect(withAnalytics.get('connect-src')).toBe(
        "'self' https://challenges.cloudflare.com https://api.stripe.com https://vitals.vercel-insights.com https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com"
      );
    });

    it('lets the tag load its pixels', () => {
      expect(withAnalytics.get('img-src')).toBe(
        "'self' data: https://store1.public.blob.vercel-storage.com https://www.googletagmanager.com https://*.google-analytics.com"
      );
    });

    it('frames nothing more than before', () => {
      expect(withAnalytics.get('frame-src')).toBe(csp.get('frame-src'));
    });
  });
  it('names no Sentry host and allows no worker until Sentry is on', () => {
    expect([csp.get('connect-src')?.includes('sentry'), csp.has('worker-src')]).toEqual([false, false]);
  });

  describe('with Sentry on', () => {
    const withSentry = directives(
      buildCsp({ nonce: 'abc123', isDev: false, sentryIngest: 'https://o4501234.ingest.us.sentry.io' })
    );

    it('lets the browser send errors to the ingest host', () => {
      expect(withSentry.get('connect-src')).toBe(
        "'self' https://challenges.cloudflare.com https://api.stripe.com https://vitals.vercel-insights.com https://o4501234.ingest.us.sentry.io"
      );
    });

    // Session Replay compresses its recording in a worker it starts from a blob URL.
    it('lets Session Replay start its compression worker', () => {
      expect(withSentry.get('worker-src')).toBe("'self' blob:");
    });

    it('allows no more scripts than before', () => {
      expect(withSentry.get('script-src')).toBe(csp.get('script-src'));
    });
  });
});

describe('ADMIN_CSP', () => {
  // Payload's admin and API keep their own scripts, so they get no script
  // policy, only protection from being framed by another site.
  it('lets only the site itself frame the admin and the API', () => {
    expect(ADMIN_CSP).toBe("frame-ancestors 'self'");
  });
});

describe('usesStrictPolicy', () => {
  it.each(['/', '/services', '/blog/a-post', '/administrator', '/apiary'])('applies to %s', (path) => {
    expect(usesStrictPolicy(path)).toBe(true);
  });

  // Payload's admin and REST/GraphQL API bring their own scripts and run
  // without the site's nonce.
  it.each(['/admin', '/admin/collections/pages', '/api', '/api/preview'])('leaves out %s', (path) => {
    expect(usesStrictPolicy(path)).toBe(false);
  });
});

describe('BASE_SECURITY_HEADERS', () => {
  // `payment` stays open for the site and Stripe's frames: without it, Apple Pay
  // and Google Pay never appear in Embedded Checkout.
  it('sets HSTS, nosniff, a referrer policy and a permissions policy', () => {
    expect(BASE_SECURITY_HEADERS).toEqual({
      'Strict-Transport-Security': 'max-age=63072000',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(self "https://js.stripe.com"), usb=()',
    });
  });
});
