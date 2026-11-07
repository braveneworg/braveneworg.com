import type { NextConfig } from 'next';

/**
 * Keep the site out of search engines until launch. `src/app/layout.tsx`
 * already renders `<meta name="robots" content="noindex, nofollow">`, but a
 * meta tag reaches only crawlers that fetch and parse the HTML. This header
 * goes out on every response — pages, images, feeds, API routes — so bots that
 * never render a page get the same instruction. Remove both at launch.
 */
const ROBOTS_HEADER = { key: 'X-Robots-Tag', value: 'noindex, nofollow' } as const;

const nextConfig: NextConfig = {
  headers: async () => [
    {
      source: '/:path*',
      headers: [ROBOTS_HEADER],
    },
  ],
};

export default nextConfig;
