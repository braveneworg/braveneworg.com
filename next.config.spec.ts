/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { modifyRouteRegex } from 'next/dist/lib/redirect-status';
import { hasLocalMatch } from 'next/dist/shared/lib/match-local-pattern';
import { hasRemoteMatch } from 'next/dist/shared/lib/match-remote-pattern';
import { getPathMatch } from 'next/dist/shared/lib/router/utils/path-match';

import type { NextConfig } from 'next';

import { robotsHeaderRules } from './src/lib/seo/indexing';

/**
 * The config as `next.config.ts` builds it in production with the production
 * store's token set to `token` and `EXTRA_MEDIA_BLOB_STORES` to `extraStores`.
 */
const loadConfig = async (token: string, extraStores = ''): Promise<NextConfig> => {
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('BLOB_PROD_READ_WRITE_TOKEN', token);
  vi.stubEnv('EXTRA_MEDIA_BLOB_STORES', extraStores);
  vi.resetModules();

  const { default: config } = await import('./next.config');
  return config;
};

/** Whether the image optimiser accepts `src`, by the same matchers Next.js uses. */
const optimises = ({ images }: NextConfig, src: string): boolean =>
  src.startsWith('/')
    ? hasLocalMatch(images?.localPatterns, src)
    : hasRemoteMatch([], images?.remotePatterns ?? [], new URL(src));

describe('next.config images', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('without a Blob token', () => {
    // `MediaImage` passes uploads on this site by path (`src/components/media-image.tsx`).
    it('optimises an upload', async () => {
      expect(optimises(await loadConfig(''), '/api/media/file/hero.png')).toBe(true);
    });

    it.each([
      ['another path on the site', '/api/audit-requests'],
      // The logo is an SVG, which `next/image` serves as-is, never optimised.
      ['the logo', '/imgs/bno.svg'],
      ['an upload with a query string', '/api/media/file/hero.png?w=1'],
      ['an absolute URL', 'https://braveneworg.test/api/media/file/hero.png'],
      ['a Blob store', 'https://store1.public.blob.vercel-storage.com/media/abc/hero.png'],
    ])('refuses %s', async (_label, src) => {
      expect(optimises(await loadConfig(''), src)).toBe(false);
    });
  });

  describe('with a Blob token', () => {
    const TOKEN = 'vercel_blob_rw_store1_placeholder';

    it('optimises an upload from the token’s store', async () => {
      expect(
        optimises(await loadConfig(TOKEN), 'https://store1.public.blob.vercel-storage.com/media/abc/hero.png')
      ).toBe(true);
    });

    it('still optimises uploads on this site by path', async () => {
      expect(optimises(await loadConfig(TOKEN), '/api/media/file/hero.png')).toBe(true);
    });

    // A wildcard host would let `/_next/image` optimise any Vercel user's store.
    it.each([
      ['another store', 'https://store2.public.blob.vercel-storage.com/media/abc/hero.png'],
      ['a query string', 'https://store1.public.blob.vercel-storage.com/media/abc/hero.png?w=1'],
      ['another path in the store', 'https://store1.public.blob.vercel-storage.com/private/hero.png'],
      ['plain http', 'http://store1.public.blob.vercel-storage.com/media/abc/hero.png'],
    ])('refuses %s', async (_label, src) => {
      expect(optimises(await loadConfig(TOKEN), src)).toBe(false);
    });
  });

  // Local work against a database whose uploads live in another environment's
  // store: the documents carry that store's URLs, and no token here names it.
  describe('with an extra store listed', () => {
    it('optimises an upload from the listed store without a token', async () => {
      expect(
        optimises(await loadConfig('', 'store2'), 'https://store2.public.blob.vercel-storage.com/media/abc/hero.png')
      ).toBe(true);
    });

    it('optimises uploads from the token’s store and the listed one alike', async () => {
      const config = await loadConfig('vercel_blob_rw_store1_placeholder', 'store2');

      expect(optimises(config, 'https://store1.public.blob.vercel-storage.com/media/abc/hero.png')).toBe(true);
      expect(optimises(config, 'https://store2.public.blob.vercel-storage.com/media/abc/hero.png')).toBe(true);
    });

    it.each([
      ['a store that is not listed', 'https://store3.public.blob.vercel-storage.com/media/abc/hero.png'],
      ['another path in the listed store', 'https://store2.public.blob.vercel-storage.com/private/hero.png'],
      ['a query string', 'https://store2.public.blob.vercel-storage.com/media/abc/hero.png?w=1'],
    ])('refuses %s', async (_label, src) => {
      expect(optimises(await loadConfig('', 'store2'), src)).toBe(false);
    });

    it('never turns a wildcard into a pattern', async () => {
      expect(
        optimises(await loadConfig('', '*'), 'https://store2.public.blob.vercel-storage.com/media/abc/hero.png')
      ).toBe(false);
    });
  });
});

/**
 * The header rules are the site's one indexing switch's to give
 * (`robotsHeaderRules`, `src/lib/seo/indexing.ts`): an
 * `X-Robots-Tag: noindex, nofollow` on every path while the site is closed to
 * search engines, and none once it is open, since a crawler follows the most
 * restrictive instruction it is given and one such header would undo the
 * pages' own `index, follow`. `withPayload` adds header rules of its own
 * after them, so the config always has a `headers` function to ask.
 */
const robotsRules = async (): Promise<unknown[]> => {
  const { headers } = await loadConfig('');
  const rules = (await headers?.()) ?? [];

  return rules.filter((rule) => rule.headers.some(({ key }) => key.toLowerCase() === 'x-robots-tag'));
};

describe('next.config headers', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('sends the robots header the site’s indexing switch asks for, and no other', async () => {
    expect(await robotsRules()).toEqual(robotsHeaderRules());
  });
});

/**
 * Whether a header rule's `source` covers `path`, by the matcher Next.js builds for it (`buildCustomRoute` in
 * `next/dist/server/lib/router-utils/filesystem.js`). Without the regex modifier `/:path*` does not match `/`.
 */
const covers = (source: string, path: string): boolean =>
  getPathMatch(source, { strict: true, removeUnnamedParams: true, regexModifier: (regex) => modifyRouteRegex(regex) })(
    path
  ) !== false;

/** The response headers the config's rules give `path`. */
const headersFor = async (path: string): Promise<Record<string, string>> => {
  const { headers } = await loadConfig('');
  const rules = (await headers?.()) ?? [];

  return Object.fromEntries(
    rules
      .filter(({ source }) => covers(source, path))
      .flatMap((rule) => rule.headers.map(({ key, value }) => [key.toLowerCase(), value]))
  );
};

// `withPayload` asks every path of the site for the colour-scheme client hint and calls it critical, for the
// admin's theme. A browser that gets `Critical-CH` for a hint it did not send drops the response and asks again:
// every first visit to a page of the site fetched its document twice, and waited for the server twice.
describe('next.config client hints', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(['/', '/services', '/web-design/wake-forest', '/audit', '/api/pages', '/administrator'])(
    'asks %s for no client hint',
    async (path) => {
      const { 'accept-ch': acceptCh, 'critical-ch': criticalCh, vary } = await headersFor(path);

      expect({ acceptCh, criticalCh, vary }).toEqual({});
    }
  );

  it.each(['/admin', '/admin/login', '/admin/collections/pages'])(
    'still asks %s for the colour scheme',
    async (path) => {
      expect(await headersFor(path)).toMatchObject({
        'accept-ch': 'Sec-CH-Prefers-Color-Scheme',
        'critical-ch': 'Sec-CH-Prefers-Color-Scheme',
        vary: 'Sec-CH-Prefers-Color-Scheme',
      });
    }
  );
});

describe('next.config stylesheets', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // A linked stylesheet is one more thing to fetch before the first paint. PageSpeed Insights' phone run draws a
  // page at once only when the document alone can be painted, and a second later otherwise
  // (`docs/lessons/tooling/pagespeed-draws-a-phone-pages-first-frame-late.md`).
  it('writes the stylesheets into the page instead of linking them', async () => {
    const { experimental } = await loadConfig('');

    expect(experimental?.inlineCss).toBe(true);
  });
});

describe('next.config output file tracing', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // `src/lib/seo/og-image.tsx` reads the font with `readFile(join(process.cwd(), …))`,
  // which the file tracer cannot follow. Without this the production function
  // has no font, the read rejects, and the Node process exits.
  it('ships the self-hosted fonts with every server function', async () => {
    const { outputFileTracingIncludes } = await loadConfig('');

    expect(outputFileTracingIncludes?.['/*']).toContain('assets/fonts/**/*');
  });
});

describe('next.config webpack build cache', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  /** The webpack config `next.config.ts` returns for a build of deployment `deploymentId`. */
  /** Stands in for webpack's `DefinePlugin`, keeping what it was asked to define. */
  class DefinePlugin {
    readonly definitions: Record<string, unknown>;

    constructor(definitions: Record<string, unknown>) {
      this.definitions = definitions;
    }
  }

  const buildWebpackConfig = async (
    deploymentId: string | undefined
  ): Promise<{ cache: { version: string }; plugins: unknown[] }> => {
    const { webpack } = await loadConfig('');
    if (typeof webpack !== 'function') {
      throw new Error('next.config.ts must define webpack()');
    }

    // `IgnorePlugin` is all `withPayload` takes from the bundler it is handed;
    // Sentry's plugin reads the project directory, the build kind and `DefinePlugin`.
    return webpack({ cache: { type: 'filesystem', version: 'next' }, module: { rules: [] }, plugins: [] }, {
      config: { deploymentId },
      dir: process.cwd(),
      dev: false,
      isServer: false,
      buildId: 'spec',
      webpack: { version: '5.0.0', IgnorePlugin: class IgnorePlugin {}, DefinePlugin },
    } as unknown as Parameters<typeof webpack>[1]);
  };

  // next/font writes `?dpl=<deployment id>` into the font URLs of the
  // stylesheet, and webpack's cache on disk would hand the next deployment
  // this one's stylesheet: the page then preloads each font under one URL and
  // the stylesheet asks for it under another.
  it('is keyed on the deployment id', async () => {
    const { cache } = await buildWebpackConfig('dpl_one');

    expect(cache.version).toBe('next|dpl_one');
  });

  it('is left as Next.js set it without a deployment id', async () => {
    const { cache } = await buildWebpackConfig(undefined);

    expect(cache.version).toBe('next');
  });

  // The proof that `withSentryConfig` wraps the build: its tree-shaking flags reach webpack.
  it("leaves Sentry's debug code out of the bundle", async () => {
    const { plugins } = await buildWebpackConfig(undefined);

    expect(plugins).toContainEqual(
      expect.objectContaining({ definitions: expect.objectContaining({ __SENTRY_DEBUG__: false }) })
    );
  });
});
