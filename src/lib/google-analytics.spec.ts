/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { runInNewContext } from 'node:vm';

import {
  expiredGoogleAnalyticsCookies,
  GOOGLE_TAG_BOOTSTRAP,
  googleAnalyticsDisableFlag,
  googleAnalyticsId,
  googleTag,
  googleTagSrc,
} from './google-analytics';

/** What the snippet leaves in the data layer: each `gtag(…)` call, as its list of arguments. */
const bootstrapCalls = (): unknown[][] => {
  const page: { window?: unknown; dataLayer?: ArrayLike<unknown>[] } = {};
  page.window = page;

  runInNewContext(GOOGLE_TAG_BOOTSTRAP, page);

  return (page.dataLayer ?? []).map((call) => Array.from(call));
};

describe('googleAnalyticsId', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is the measurement ID the owner set', () => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'G-AB12CD34EF');

    expect(googleAnalyticsId()).toBe('G-AB12CD34EF');
  });

  // A value pasted into a dashboard often carries a trailing newline.
  it('ignores white space around it', () => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', ' G-AB12CD34EF\n');

    expect(googleAnalyticsId()).toBe('G-AB12CD34EF');
  });

  // The ID is written into a script address, so nothing but a measurement ID
  // gets through: not a Universal Analytics ID, a Tag Manager container or a URL.
  it.each([undefined, '', 'off', 'UA-12345-1', 'GTM-ABC123', 'g-ab12cd34ef', 'G-AB12&l=x', 'G-AB12"><script>'])(
    'is undefined for %j',
    (value) => {
      vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', value);

      expect(googleAnalyticsId()).toBeUndefined();
    }
  );
});

describe('googleTagSrc', () => {
  // Google's install page loads the tag from gtm.js, by tag ID.
  it('is the Google tag for the measurement ID', () => {
    expect(googleTagSrc('G-AB12CD34EF')).toBe('https://www.googletagmanager.com/gtm.js?id=G-AB12CD34EF');
  });
});

describe('GOOGLE_TAG_BOOTSTRAP', () => {
  it('denies every kind of storage before anything else', () => {
    expect(bootstrapCalls()[0]).toEqual([
      'consent',
      'default',
      { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' },
    ]);
  });

  // The snippet runs only once the visitor has allowed analytics, and
  // analytics is all they were asked about: the advertising kinds stay denied.
  it('then grants analytics storage and nothing else', () => {
    expect(bootstrapCalls()[1]).toEqual(['consent', 'update', { analytics_storage: 'granted' }]);
  });

  it('starts the tag last, with the time', () => {
    const calls = bootstrapCalls();

    // The date belongs to the snippet's own context, so `instanceof Date` would not see it.
    expect([calls.length, calls[2]?.[0], Object.prototype.toString.call(calls[2]?.[1])]).toEqual([
      3,
      'js',
      '[object Date]',
    ]);
  });

  // The tag reads its commands as `arguments` objects; a plain array is ignored.
  it('pushes each command as an arguments object', () => {
    const page: { window?: unknown; dataLayer?: unknown[] } = {};
    page.window = page;

    runInNewContext(GOOGLE_TAG_BOOTSTRAP, page);

    expect(Object.prototype.toString.call(page.dataLayer?.[0])).toBe('[object Arguments]');
  });
});

describe('googleAnalyticsDisableFlag', () => {
  it('is the window property Google Analytics checks before it sends or stores anything', () => {
    expect(googleAnalyticsDisableFlag('G-AB12CD34EF')).toBe('ga-disable-G-AB12CD34EF');
  });
});

describe('expiredGoogleAnalyticsCookies', () => {
  it('expires the visitor cookie and every session cookie, and leaves the rest alone', () => {
    const names = expiredGoogleAnalyticsCookies('theme=dark; _ga=GA1.1.1.2; _ga_AB12CD34EF=GS2.1.s1; _gather=1', 'x')
      .map((cookie) => cookie.split('=')[0])
      .filter((name, index, all) => all.indexOf(name) === index);

    expect(names).toEqual(['_ga', '_ga_AB12CD34EF']);
  });

  // The tag sets its cookies on the widest domain it can, and a cookie is
  // only removed by a write that names the same domain.
  it('writes each one for the host and for every parent domain', () => {
    expect(expiredGoogleAnalyticsCookies('_ga=GA1.1.1.2', 'www.example.com')).toEqual([
      '_ga=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/',
      '_ga=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/; Domain=www.example.com',
      '_ga=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/; Domain=example.com',
    ]);
  });

  it('writes nothing when there is no Google Analytics cookie', () => {
    expect(expiredGoogleAnalyticsCookies('theme=dark', 'www.example.com')).toEqual([]);
  });

  it('writes nothing when there is no cookie at all', () => {
    expect(expiredGoogleAnalyticsCookies('', 'www.example.com')).toEqual([]);
  });
});

describe('googleTag', () => {
  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'gtag');
  });

  it('is the function Google’s snippet defined on the page', () => {
    const gtag = vi.fn();
    Reflect.set(globalThis, 'gtag', gtag);

    expect(googleTag()).toBe(gtag);
  });

  // The snippet runs only for a visitor who allowed analytics.
  it('is undefined on a page where the snippet has not run', () => {
    expect(googleTag()).toBeUndefined();
  });
});
