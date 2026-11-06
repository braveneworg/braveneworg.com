import { withPayload } from '@payloadcms/next/withPayload';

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
  images: {
    formats: ['image/avif', 'image/webp'],
  },
});
