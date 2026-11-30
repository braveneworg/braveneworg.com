/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { withPayload } from '@payloadcms/next/withPayload';
import { withSentryConfig } from '@sentry/nextjs/config';
import type { NextConfig } from 'next';

import { blobOrigin, extraBlobOrigins } from './src/lib/blob-origin';
import { blobToken } from './src/lib/blob-token';
import { clientHintsForAdminOnly } from './src/lib/client-hint-headers';
import { sentryBuildOptions } from './src/lib/sentry-build';
import { robotsHeaderRules } from './src/lib/seo/indexing';
import { keyCacheOnDeployment, type WebpackConfigWithCache } from './src/lib/webpack-deployment-cache';

const mediaOrigin = blobOrigin(blobToken(process.env));

/**
 * Every Blob store `next/image` may optimise from: the one behind this
 * environment's token, then any listed in `EXTRA_MEDIA_BLOB_STORES`.
 */
const mediaOrigins = [
  ...new Set([...(mediaOrigin ? [mediaOrigin] : []), ...extraBlobOrigins(process.env.EXTRA_MEDIA_BLOB_STORES)]),
];

const config = withPayload({
  // The robots header is the indexing switch's to give: `X-Robots-Tag: noindex, nofollow` on every path while
  // the site is closed to search engines, and no rule once it is open. `withPayload` keeps these rules and
  // appends its own `/:path*` rule after them; the export below narrows that one.
  headers: async () => robotsHeaderRules(),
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
    // tree, which the frontend and Payload root layouts export
    // (`src/collections/AGENTS.md`, "Generated files").
    instantInsights: {
      validationLevel: 'manual-warning',
    },
    // The stylesheets are written into each page's `<head>` instead of linked, so the document alone is enough
    // to paint it: no stylesheet is fetched first. PageSpeed Insights' phone run draws such a page at once and
    // any other a second later (`docs/lessons/tooling/pagespeed-draws-a-phone-pages-first-frame-late.md`). A
    // browser would then paint a page that is still arriving; `WaitForPageEnd` in the frontend layout holds
    // the first paint for the whole of it. The flag is for every route, the admin's included (`inlineCss.md`).
    inlineCss: true,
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

const nextConfig: NextConfig = {
  ...config,
  // `withPayload` asks every path for the colour-scheme client hint and marks it critical, for the admin's theme.
  // A browser that did not send a critical hint drops the response and asks again, so every first visit to a page
  // of the site fetched its document twice. Only the admin reads the hint, and only the admin asks for it.
  headers: async () => clientHintsForAdminOnly((await config.headers?.()) ?? []),
};

// Sentry wraps the finished config, `clientHintsForAdminOnly` included: it adds its webpack plugin (source maps,
// the bundle's tree-shaking flags) and leaves the headers alone. What it does is `sentryBuildOptions`'s to say.
export default withSentryConfig(nextConfig, sentryBuildOptions(process.env));
