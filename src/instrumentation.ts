import * as Sentry from '@sentry/nextjs';

import { startServerSentry } from '@/lib/server-sentry';

/** Next calls this once per server runtime, before the first request. */
export const register = (): void => {
  startServerSentry(Sentry, process.env);
};

/**
 * Errors thrown while rendering a Server Component, in a route handler, in
 * a Server Action or in the proxy. It sends nothing until `register` has
 * started Sentry, so without a DSN it is a no-op.
 */
export const onRequestError = Sentry.captureRequestError;
