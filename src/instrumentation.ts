/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import * as Sentry from '@sentry/nextjs';

import { startServerSentry } from '@/lib/server-sentry';

/**
 * Next calls this once per server runtime, before the first request. In
 * Node.js the logger's error lines go to Sentry too; the edge runtime loads
 * no logger, since winston needs Node's streams.
 */
export const register = async (): Promise<void> => {
  const reportErrorsTo =
    process.env.NEXT_RUNTIME === 'nodejs' ? (await import('@/lib/logger')).reportErrorsTo : undefined;

  startServerSentry(Sentry, process.env, reportErrorsTo);
};

/**
 * Errors thrown while rendering a Server Component, in a route handler, in
 * a Server Action or in the proxy. It sends nothing until `register` has
 * started Sentry, so without a DSN it is a no-op.
 */
export const onRequestError = Sentry.captureRequestError;
