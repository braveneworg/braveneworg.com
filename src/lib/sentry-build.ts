/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { SentryBuildOptions } from '@sentry/nextjs/config';

/** `process.env`, or the part of it a spec hands in: `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `CI`. */
type SentryBuildEnv = Readonly<Record<string, string | undefined>>;

/**
 * What `withSentryConfig` in `next.config.ts` does to the build. With
 * `SENTRY_AUTH_TOKEN` (set on Vercel's Production environment, so the
 * deploy's build has it and the CI build does not), the browser's and the
 * server's source maps are uploaded and the browser's are then deleted, so
 * none is ever served. A failed upload warns and the build goes on.
 *
 * The SDK's build-time wrappers around routes, pages and the proxy are off:
 * Next's `onRequestError` (`src/instrumentation.ts`) reports the same
 * errors without touching every route, and there is no tracing for the
 * wrappers to add. Its build-time instrumentation of server packages is off
 * too: it rewrote the bundled MongoDB driver, and no page could be built
 * ("reading 'CLUSTER_TIME_RECEIVED'"). Pino, which Payload keeps external,
 * is still hooked when it is loaded. The bundle drops the SDK's debug code and the replay
 * recorders for iframes and shadow DOM, which this site has none of worth
 * recording.
 */
export const sentryBuildOptions = (env: SentryBuildEnv): SentryBuildOptions => {
  const authToken = env.SENTRY_AUTH_TOKEN?.trim() || undefined;

  return {
    org: env.SENTRY_ORG,
    project: env.SENTRY_PROJECT,
    authToken,
    silent: !env.CI,
    telemetry: false,
    widenClientFileUpload: true,
    sourcemaps: { disable: authToken === undefined, deleteSourcemapsAfterUpload: true },
    errorHandler: (error: Error) => {
      console.warn(`Sentry: source maps were not uploaded (${error.message}). The build goes on.`);
    },
    suppressOnRouterTransitionStartWarning: true,
    buildTimeInstrumentation: false,
    webpack: {
      autoInstrumentServerFunctions: false,
      autoInstrumentMiddleware: false,
      autoInstrumentAppDirectory: false,
      automaticVercelMonitors: false,
    },
    bundleSizeOptimizations: {
      excludeDebugStatements: true,
      excludeReplayIframe: true,
      excludeReplayShadowDom: true,
    },
  };
};
