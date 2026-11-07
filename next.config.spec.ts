import { hasLocalMatch } from 'next/dist/shared/lib/match-local-pattern';
import { hasRemoteMatch } from 'next/dist/shared/lib/match-remote-pattern';

import type { NextConfig } from 'next';

/** The config as `next.config.ts` builds it in production with the production store's token set to `token`. */
const loadConfig = async (token: string): Promise<NextConfig> => {
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('BLOB_PROD_READ_WRITE_TOKEN', token);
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
    it.each(['/api/media/file/hero.png', '/imgs/bno.png'])('optimises %s', async (src) => {
      expect(optimises(await loadConfig(''), src)).toBe(true);
    });

    it.each([
      ['another path on the site', '/api/audit-requests'],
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
});
