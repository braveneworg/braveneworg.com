/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type * as SentrySdk from '@sentry/nextjs';
import type { Breadcrumb, Event } from '@sentry/nextjs';

/**
 * Everything about Sentry that the server, the browser and the CSP share:
 * the DSN, the host events go to, the environment, and the scrubbing every
 * event passes through before it leaves. The browser imports this module
 * before Sentry is loaded, so it holds types from the SDK and no code.
 *
 * The site is on Sentry's free plan. What keeps it there: errors only (no
 * tracing, no logs), Session Replay on errors only, and the client errors
 * the server already reported are not sent twice (`browser-sentry.ts`).
 */

/** The options `Sentry.init` takes, in every runtime. */
export type SentryOptions = Parameters<typeof SentrySdk.init>[0];

/** One integration, as `SentryOptions['integrations']` lists them. */
export type SentryIntegration = Extract<NonNullable<SentryOptions['integrations']>, unknown[]>[number];

/**
 * What the SDK may collect, the same on the server and in the browser. SDK 11
 * collects nearly everything unless told not to: the user, cookies, every
 * header, request bodies (on this site, what a visitor typed into a form),
 * query strings (a Checkout Session id) and the values of local variables in
 * a stack frame (whatever a Server Action held). All of it is off; the user
 * agent alone is kept, to tell one browser's bug from another's.
 */
export const DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: { request: { allow: ['user-agent'] }, response: false },
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
} as const satisfies NonNullable<SentryOptions['dataCollection']>;

/**
 * Drops what it is handed. SDK 11 sends logs and metrics unless a
 * `beforeSendLog` and a `beforeSendMetric` drop them, and the free plan's
 * quotas for both are small: errors are what the site reports.
 */
export const dropAll = (): null => null;

/**
 * The owner's DSN (`NEXT_PUBLIC_SENTRY_DSN`), or `undefined`. Without a
 * well-formed one, Sentry is never started, on the server or in the browser,
 * and the CSP names no Sentry host. A DSN is public: it lets a browser send
 * events and nothing else.
 */
export const sentryDsn = (value: string | undefined): string | undefined => {
  const dsn = value?.trim() ?? '';

  if (!URL.canParse(dsn)) {
    return undefined;
  }

  const { protocol, username, pathname } = new URL(dsn);
  const hasProject = /^\/\d+$/.test(pathname);

  return (protocol === 'https:' || protocol === 'http:') && username !== '' && hasProject ? dsn : undefined;
};

/** The origin a DSN sends events to, which the CSP's `connect-src` must allow. */
export const sentryIngestOrigin = (dsn: string): string => new URL(dsn).origin;

interface EnvironmentSource {
  vercelEnv: string | undefined;
  nodeEnv: string | undefined;
}

/** Vercel's environment (production, preview, development) when there is one; Node's off Vercel. */
export const sentryEnvironment = ({ vercelEnv, nodeEnv }: EnvironmentSource): string =>
  vercelEnv ?? nodeEnv ?? 'development';

/**
 * The pages whose address holds a secret: a token that opens an invoice, an
 * estimate or an audit's pay page to whoever has it.
 */
const TOKEN_PATH = /(\/(?:invoice|estimate|audit\/pay)\/)[^/?#\s]+/g;
const QUERY_AND_FRAGMENT = /[?#][^\s]*/;
const TOKEN_PAGE = /^\/(?:invoice|estimate|audit\/pay)\/[^/]+/;

/** A page whose address holds a token: a replay records nothing there. */
export const isTokenPage = (pathname: string): boolean => TOKEN_PAGE.test(pathname);

/**
 * An address with its token hidden and its query string and fragment gone:
 * the query can hold a Checkout Session id (`?session_id=`) or a preview
 * secret, and neither belongs in an error report.
 */
export const scrubUrl = (url: string): string => url.replace(QUERY_AND_FRAGMENT, '').replace(TOKEN_PATH, '$1[token]');

/** Hides every token in free text, leaving any query string: a message is not an address. */
const scrubText = (text: string): string => text.replace(TOKEN_PATH, '$1[token]');

const URL_KEYS = ['url', 'from', 'to'] as const;

export const scrubBreadcrumb = (breadcrumb: Breadcrumb): Breadcrumb => {
  const { data, message } = breadcrumb;

  return {
    ...breadcrumb,
    ...(message === undefined ? {} : { message: scrubText(message) }),
    ...(data === undefined
      ? {}
      : {
          data: Object.fromEntries(
            Object.entries(data).map(([key, value]) => [
              key,
              URL_KEYS.some((urlKey) => urlKey === key) && typeof value === 'string' ? scrubUrl(value) : value,
            ])
          ),
        }),
  };
};

const USER_AGENT = 'user-agent';

/** A replay's event lists the pages it saw; Sentry's `Event` type does not name the field. */
interface EventWithUrls extends Event {
  urls?: string[];
}

/**
 * The event as it may leave the site. Sentry is told to collect no personal
 * data (`DATA_COLLECTION`); this is the second line, for what the SDK
 * gathers anyway: tokens in addresses, query strings, cookies, form posts,
 * request headers but the user agent, and any user.
 */
export const scrubEvent = <T extends Event>(event: T): T => {
  const { request, user: _user, transaction, breadcrumbs, urls, ...rest }: EventWithUrls = event;

  const scrubbed: EventWithUrls = {
    ...rest,
    ...(transaction === undefined ? {} : { transaction: scrubUrl(transaction) }),
    ...(breadcrumbs === undefined ? {} : { breadcrumbs: breadcrumbs.map(scrubBreadcrumb) }),
    ...(urls === undefined ? {} : { urls: urls.map(scrubUrl) }),
  };

  if (request !== undefined) {
    const { url, headers, cookies: _cookies, query_string: _query, data: _data, ...keptRequest } = request;

    scrubbed.request = {
      ...keptRequest,
      ...(url === undefined ? {} : { url: scrubUrl(url) }),
      ...(headers === undefined
        ? {}
        : {
            headers: Object.fromEntries(Object.entries(headers).filter(([name]) => name.toLowerCase() === USER_AGENT)),
          }),
    };
  }

  return scrubbed as T;
};
