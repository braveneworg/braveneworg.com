/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type * as SentrySdk from '@sentry/nextjs';

import type { ErrorReporter } from '@/lib/logger';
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

/** The calls the server needs from the SDK, so a spec can hand in its own. */
export interface ServerSentry {
  init: (options: SentryOptions) => unknown;
  pinoIntegration: (options: Parameters<typeof SentrySdk.pinoIntegration>[0]) => SentryIntegration;
  httpIntegration: (options: NonNullable<Parameters<typeof SentrySdk.httpIntegration>[0]>) => SentryIntegration;
  captureException: (error: unknown) => unknown;
  captureMessage: (message: string, level: 'error') => unknown;
}

/** `reportErrorsTo` from `src/lib/logger.ts`, handed in so this module never loads winston. */
type ReportErrorsTo = (reporter: ErrorReporter) => void;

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
 * `onRequestError`. The errors the site catches itself and logs with
 * `logger.error` reach it through `reportErrorsTo`: a line that carries an
 * Error is reported as that Error, and one without as an error message, so
 * Sentry groups it by its words rather than by this module's stack.
 * Payload's own error messages reach it through the pino integration, since
 * Payload's logger is pino. No logs, metrics, traces or sessions are sent:
 * each draws on a quota the free plan keeps small.
 */
export const startServerSentry = (
  sentry: ServerSentry,
  env: ServerSentryEnv,
  reportErrorsTo?: ReportErrorsTo
): void => {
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

  reportErrorsTo?.(({ message, error }) => {
    if (error === undefined) {
      sentry.captureMessage(message, 'error');
    } else {
      sentry.captureException(error);
    }
  });
};
