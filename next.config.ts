import { withPayload } from '@payloadcms/next/withPayload';

import { blobOrigin, extraBlobOrigins } from './src/lib/blob-origin';
import { blobToken } from './src/lib/blob-token';
import { keyCacheOnDeployment, type WebpackConfigWithCache } from './src/lib/webpack-deployment-cache';

const mediaOrigin = blobOrigin(blobToken(process.env));

/**
 * Every Blob store `next/image` may optimise from: the one behind this
 * environment's token, then any listed in `EXTRA_MEDIA_BLOB_STORES`.
 */
const mediaOrigins = [
  ...new Set([...(mediaOrigin ? [mediaOrigin] : []), ...extraBlobOrigins(process.env.EXTRA_MEDIA_BLOB_STORES)]),
];

/**
 * Keep the site out of search engines until launch. This header goes out on
 * every response — pages, images, feeds, API routes — so bots that never
 * render a page get the instruction too. The pages' own
 * `<meta name="robots">` (`src/app/(frontend)/layout.tsx`) already says
 * `index, follow`; a crawler follows the more restrictive of the two, so the
 * site stays out until this header is removed (README "Launch checklist").
 */
const ROBOTS_HEADER = { key: 'X-Robots-Tag', value: 'noindex, nofollow' } as const;

export default withPayload({
  // `withPayload` keeps these rules and appends its own `/:path*` rule after them.
  headers: async () => [
    {
      source: '/:path*',
      headers: [ROBOTS_HEADER],
    },
  ],
  // `'use cache'` + `cacheTag` + `cacheLife` in `src/lib/repositories` need
  // Cache Components; the docs pair it with `partialPrefetching`.
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Every page blocks on purpose: it renders per request so the CSP nonce
    // reaches its scripts (see `instant` in the frontend layout). Validate only
    // segments that opt in with `instant`, rather than warning on every page
    // in dev that it is not instant (`instant.md`, "Configuring validation
    // defaults"). This level governs navigation validation only: the
    // blocking-route check still needs an `instant = false` in each route
    // tree, which the frontend and Payload root layouts export (AGENTS.md,
    // "Payload CMS").
    instantInsights: {
      validationLevel: 'manual-warning',
    },
  },
  // Metadata blocks for every client instead of streaming. Streamed metadata
  // starts the response inside a Suspense boundary, so a `notFound()` from a
  // page or `generateMetadata` came back as a 200 with `noindex`; blocking
  // keeps a real 404. Every page already blocks on the same cached reads in
  // the frontend layout, so nothing is lost (`htmlLimitedBots.md`).
  htmlLimitedBots: /.*/,
  // `src/lib/seo/og-image.tsx` reads its font by a path built at runtime,
  // which the file tracer cannot follow, so the production function bundle
  // had no font: the read rejected and the Node process exited (`exit status
  // 128` in the Vercel logs). Ship the fonts with every server function.
  outputFileTracingIncludes: {
    '/*': ['assets/fonts/**/*'],
  },
  // The stylesheet holds the deployment id in its font URLs, and webpack's
  // cache on disk does not know it: a deployment shipped an earlier one's
  // stylesheet, and every font was preloaded under one URL and loaded under
  // another. A build with a deployment id starts from a cache of its own.
  // `withPayload` runs this before its own webpack changes.
  webpack: (config: WebpackConfigWithCache, { config: { deploymentId } }) => keyCacheOnDeployment(config, deploymentId),
  images: {
    formats: ['image/avif', 'image/webp'],
    // Only Payload uploads go through the optimiser; the logo is an SVG, which
    // `next/image` serves as-is. Uploads on this site go by path: `MediaImage`
    // turns Payload's absolute upload URLs into paths, so the optimiser reads
    // them from the app, not its own origin.
    localPatterns: [{ pathname: '/api/media/file/**', search: '' }],
    // With a Blob token, uploads live on that one store's CDN. Only its host
    // and those of the stores named in `EXTRA_MEDIA_BLOB_STORES` are allowed,
    // never `*.public.blob.vercel-storage.com`, which would let `/_next/image`
    // optimise any Vercel user's store.
    remotePatterns: mediaOrigins.map((origin) => ({
      protocol: 'https' as const,
      hostname: new URL(origin).hostname,
      pathname: '/media/**',
      search: '',
    })),
  },
});
