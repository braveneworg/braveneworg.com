import { hasLocalMatch } from 'next/dist/shared/lib/match-local-pattern';
import { hasRemoteMatch } from 'next/dist/shared/lib/match-remote-pattern';

import type { NextConfig } from 'next';

const SERVER_URL = 'https://braveneworg.test';

/** The config as `next build` sees it with `NEXT_PUBLIC_SERVER_URL` set (or empty). */
const loadImages = async (serverUrl: string): Promise<NonNullable<NextConfig['images']>> => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_SERVER_URL', serverUrl);
  const { default: config } = await import('./next.config');

  return config.images ?? {};
};

/** Whether `next/image` may optimise `src`, by the same matchers Next.js uses. */
const optimises = ({ localPatterns, remotePatterns = [] }: NonNullable<NextConfig['images']>, src: string): boolean =>
  src.startsWith('/') ? hasLocalMatch(localPatterns, src) : hasRemoteMatch([], remotePatterns, new URL(src));

describe('next.config images', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // Payload builds upload URLs from `serverURL`, so with it set every media
  // URL is absolute and `next/image` treats it as remote.
  it('optimises an upload at the absolute URL Payload gives it', async () => {
    expect(optimises(await loadImages(SERVER_URL), `${SERVER_URL}/api/media/file/hero.png`)).toBe(true);
  });

  it('optimises an upload at the relative URL Payload gives it with no server URL', async () => {
    expect(optimises(await loadImages(''), '/api/media/file/hero.png')).toBe(true);
  });

  it('optimises the logo', async () => {
    expect(optimises(await loadImages(SERVER_URL), '/imgs/bno.png')).toBe(true);
  });

  it.each([
    ['another path on the site', `${SERVER_URL}/api/users`],
    ['another path on the site, relative', '/api/audit-requests'],
    ['an upload with a query string', `${SERVER_URL}/api/media/file/hero.png?w=1`],
    ['another host', 'https://example.com/api/media/file/hero.png'],
  ])('refuses %s', async (_label, src) => {
    expect(optimises(await loadImages(SERVER_URL), src)).toBe(false);
  });

  it('allows no remote host when the server URL is unset', async () => {
    expect((await loadImages('')).remotePatterns).toEqual([]);
  });
});
