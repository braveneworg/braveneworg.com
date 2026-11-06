import { withPayload } from '@payloadcms/next/withPayload';

const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL;
/** Payload's file route for the `media` collection. */
const MEDIA_FILES = '/api/media/file/**';

export default withPayload({
  // `'use cache'` + `cacheTag` + `cacheLife` in `src/lib/repositories` need
  // Cache Components; the docs pair it with `partialPrefetching`.
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Every page blocks on purpose: it renders per request so the CSP nonce
    // reaches its scripts (see `instant` in the frontend layout). Validate only
    // segments that opt in with `instant`, rather than warning on every page
    // in dev that it is not instant (`instant.md`, "Configuring validation
    // defaults").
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
  images: {
    formats: ['image/avif', 'image/webp'],
    // Only the logo and Payload uploads go through the optimiser. Payload
    // builds upload URLs from `serverURL`, so they are absolute (remote, to
    // `next/image`) whenever NEXT_PUBLIC_SERVER_URL is set.
    localPatterns: [
      { pathname: '/imgs/**', search: '' },
      { pathname: MEDIA_FILES, search: '' },
    ],
    remotePatterns: SERVER_URL ? [new URL(`${SERVER_URL}${MEDIA_FILES}`)] : [],
  },
});
