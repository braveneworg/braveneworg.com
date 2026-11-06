import { hasLocalMatch } from 'next/dist/shared/lib/match-local-pattern';
import { hasRemoteMatch } from 'next/dist/shared/lib/match-remote-pattern';

import config from './next.config';

const { localPatterns, remotePatterns = [] } = config.images ?? {};

/** Whether the image optimiser accepts `src`, by the same matchers Next.js uses. */
const optimises = (src: string): boolean =>
  src.startsWith('/') ? hasLocalMatch(localPatterns, src) : hasRemoteMatch([], remotePatterns, new URL(src));

describe('next.config images', () => {
  // `MediaImage` passes uploads by path (`src/components/media-image.tsx`).
  it.each(['/api/media/file/hero.png', '/imgs/bno.png'])('optimises %s', (src) => {
    expect(optimises(src)).toBe(true);
  });

  it.each([
    ['another path on the site', '/api/audit-requests'],
    ['an upload with a query string', '/api/media/file/hero.png?w=1'],
    ['an absolute URL', 'https://braveneworg.test/api/media/file/hero.png'],
  ])('refuses %s', (_label, src) => {
    expect(optimises(src)).toBe(false);
  });
});
