import type * as SentrySdk from '@sentry/nextjs';

import {
  DATA_COLLECTION,
  dropAll,
  scrubBreadcrumb,
  scrubEvent,
  sentryDsn,
  sentryEnvironment,
  type SentryIntegration,
  type SentryOptions,
} from '@/lib/sentry';

/** The two calls the server needs from the SDK, so a spec can hand in its own. */
export interface ServerSentry {
  init: (options: SentryOptions) => unknown;
  pinoIntegration: (options: Parameters<typeof SentrySdk.pinoIntegration>[0]) => SentryIntegration;
  httpIntegration: (options: NonNullable<Parameters<typeof SentrySdk.httpIntegration>[0]>) => SentryIntegration;
}

/**
 * Defaults the server goes without: the process's release-health session,
 * and the request integration, which counts a session per request and is
 * added again with that off.
 */
const REPLACED_DEFAULTS = new Set(['ProcessSession', 'Http']);

interface ServerSentryEnv {
  NEXT_PUBLIC_SENTRY_DSN?: string;
  VERCEL_ENV?: string;
  NODE_ENV?: string;
}

/**
 * Starts Sentry in the Node.js and edge runtimes (`src/instrumentation.ts`),
 * or does nothing without a DSN. Errors thrown while rendering, in a route
 * handler, in a Server Action or in the proxy reach it through Next's
 * `onRequestError`; the errors the site catches itself and logs with
 * `payload.logger.error` reach it through the pino integration, since
 * Payload's logger is pino. No logs, metrics, traces or sessions are sent:
 * each draws on a quota the free plan keeps small.
 */
export const startServerSentry = (sentry: ServerSentry, env: ServerSentryEnv): void => {
  const dsn = sentryDsn(env.NEXT_PUBLIC_SENTRY_DSN);

  if (dsn === undefined) {
    return;
  }

  const own = [
    sentry.httpIntegration({ sessions: false }),
    sentry.pinoIntegration({ error: { levels: ['error', 'fatal'] }, log: { levels: [] } }),
  ];

  sentry.init({
    dsn,
    environment: sentryEnvironment({ vercelEnv: env.VERCEL_ENV, nodeEnv: env.NODE_ENV }),
    dataCollection: DATA_COLLECTION,
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
    beforeSendLog: dropAll,
    beforeSendMetric: dropAll,
    integrations: (defaults) => [...defaults.filter(({ name }) => !REPLACED_DEFAULTS.has(name)), ...own],
  });
};
