import { hasLocalMatch } from 'next/dist/shared/lib/match-local-pattern';
import { hasRemoteMatch } from 'next/dist/shared/lib/match-remote-pattern';

import type { NextConfig } from 'next';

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
 * The `<meta name="robots">` tag in `src/app/(frontend)/layout.tsx` only
 * reaches crawlers that fetch and parse HTML. The `X-Robots-Tag` response
 * header covers every response the server sends — pages, images, feeds, API
 * routes — so a bot that never renders the page still gets the instruction.
 */
const resolveHeaders = async (): Promise<Awaited<ReturnType<NonNullable<NextConfig['headers']>>>> => {
  const { headers } = await loadConfig('');
  if (typeof headers !== 'function') {
    throw new Error('next.config.ts must define headers()');
  }

  return headers();
};

describe('next.config headers', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('applies a rule to every path', async () => {
    const rules = await resolveHeaders();

    expect(rules.map(({ source }) => source)).toContain('/:path*');
  });

  it('tells crawlers not to index or follow on every response', async () => {
    const rules = await resolveHeaders();
    const everyPath = rules.find(({ source }) => source === '/:path*');

    expect(everyPath?.headers).toContainEqual({ key: 'X-Robots-Tag', value: 'noindex, nofollow' });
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
  const buildWebpackConfig = async (deploymentId: string | undefined): Promise<{ cache: { version: string } }> => {
    const { webpack } = await loadConfig('');
    if (typeof webpack !== 'function') {
      throw new Error('next.config.ts must define webpack()');
    }

    // `IgnorePlugin` is all `withPayload` takes from the bundler it is handed.
    return webpack({ cache: { type: 'filesystem', version: 'next' } }, {
      config: { deploymentId },
      webpack: { IgnorePlugin: class IgnorePlugin {} },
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
});
