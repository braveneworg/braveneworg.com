/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Everything the site knows about Google Analytics that more than one module
 * needs: the hosts the CSP allows, the script the Google tag loads from, the
 * snippet that starts it, the property Google checks before it sends
 * anything, and the measurement ID.
 *
 * The script address and the snippet follow Google's install page
 * (https://developers.google.com/tag-platform/gtagjs/install), which loads
 * the tag from `gtm.js` and no longer sends a `config` command. The hosts are
 * the ones its CSP guide lists for "Google Analytics without any Ads features"
 * (https://developers.google.com/tag-platform/security/guides/csp).
 */
export const GOOGLE_TAG_HOST = 'https://www.googletagmanager.com';
export const GOOGLE_ANALYTICS_HOSTS = 'https://*.google-analytics.com';
export const GOOGLE_HOSTS = 'https://*.google.com';

/** A GA4 measurement ID and nothing else: the value is written into a script address. */
const MEASUREMENT_ID = /^G-[A-Z0-9]{4,20}$/;

/** Cookie names the tag writes: `_ga` tells visitors apart, `_ga_<id>` holds the session. */
const ANALYTICS_COOKIE = /^_ga(_|$)/;

/**
 * The owner's GA4 measurement ID (`NEXT_PUBLIC_GA_MEASUREMENT_ID`), or
 * `undefined`. Without a well-formed ID there is no banner, no tag and no
 * Google host in the CSP.
 */
export const googleAnalyticsId = (): string | undefined => {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? '';

  return MEASUREMENT_ID.test(id) ? id : undefined;
};

export const googleTagSrc = (id: string): string => `${GOOGLE_TAG_HOST}/gtm.js?id=${id}`;

/**
 * Google's own snippet, kept as text because the tag reads each command as
 * an `arguments` object. It runs only after the visitor has allowed
 * analytics: every kind of storage starts denied, as Google's consent mode
 * asks, then analytics storage alone is granted, then the tag starts.
 */
export const GOOGLE_TAG_BOOTSTRAP = [
  'window.dataLayer = window.dataLayer || [];',
  'function gtag(){dataLayer.push(arguments);}',
  "gtag('consent', 'default', {'ad_storage': 'denied', 'ad_user_data': 'denied', 'ad_personalization': 'denied', 'analytics_storage': 'denied'});",
  "gtag('consent', 'update', {'analytics_storage': 'granted'});",
  "gtag('js', new Date());",
].join('\n');

/**
 * The function Google's snippet defines, `gtag`, by the two commands the
 * site gives it after the snippet has run.
 */
export interface GoogleTag {
  (command: 'consent', action: 'update', consent: { analytics_storage: 'granted' | 'denied' }): void;
  (command: 'event', name: string, parameters: Record<string, string | number>): void;
}

/**
 * The Google tag's function, once the snippet has run on this page, which it
 * does only for a visitor who allowed analytics. `undefined` anywhere else.
 */
export const googleTag = (): GoogleTag | undefined => Reflect.get(globalThis, 'gtag') as GoogleTag | undefined;

/** The window property that, while `true`, stops Google Analytics sending data or setting a cookie. */
export const googleAnalyticsDisableFlag = (id: string): string => `ga-disable-${id}`;

/** The host and each parent domain above the top-level one: `www.example.com`, `example.com`. */
const cookieDomains = (hostname: string): string[] => {
  const labels = hostname.split('.');

  return labels
    .map((_, index) => labels.slice(index).join('.'))
    .filter((domain, index) => index === 0 || domain.includes('.'));
};

/**
 * The writes that remove Google Analytics' cookies, given `document.cookie`
 * and the page's host. The tag sets its cookies on the widest domain it can,
 * and a cookie goes only when a write names the domain it was set on, so each
 * one is expired for the host alone and for every parent domain.
 */
export const expiredGoogleAnalyticsCookies = (cookie: string, hostname: string): string[] =>
  cookie
    .split('; ')
    .map((pair) => pair.split('=')[0] ?? '')
    .filter((name) => ANALYTICS_COOKIE.test(name))
    .flatMap((name) => {
      const expired = `${name}=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/`;

      return [expired, ...cookieDomains(hostname).map((domain) => `${expired}; Domain=${domain}`)];
    });
