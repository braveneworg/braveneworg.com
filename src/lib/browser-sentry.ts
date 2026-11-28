/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type * as SentrySdk from '@sentry/nextjs';

import {
  DATA_COLLECTION,
  dropAll,
  isTokenPage,
  scrubBreadcrumb,
  scrubEvent,
  sentryDsn,
  sentryEnvironment,
  type SentryIntegration,
  type SentryOptions,
} from '@/lib/sentry';

type ReplayOptions = NonNullable<Parameters<typeof SentrySdk.replayIntegration>[0]>;

/** What the browser needs from the SDK, so a spec can hand in its own. */
export interface BrowserSdk {
  init: (options: SentryOptions) => unknown;
  captureException: (error: unknown) => unknown;
  addEventProcessor: (processor: typeof scrubEvent) => void;
  replayIntegration: (options: ReplayOptions) => SentryIntegration;
}

type Listener = (event: { error?: unknown; reason?: unknown }) => void;

/** The parts of `window` this module touches. */
export interface BrowserWindow {
  location: { origin: string; pathname: string };
  document: { readyState: string };
  addEventListener: (type: string, listener: Listener) => void;
  removeEventListener: (type: string, listener: Listener) => void;
  requestIdleCallback?: ((callback: () => void, options?: { timeout: number }) => number) | undefined;
}

interface BrowserSentryDeps {
  dsn: string | undefined;
  environment: string;
  load: () => Promise<BrowserSdk>;
  getWindow: () => BrowserWindow;
}

interface BrowserSentry {
  /** Loads and starts the SDK, once; answers it, or `undefined` without a DSN or when the chunk fails. */
  start: () => Promise<BrowserSdk | undefined>;
  /** Starts the SDK once the page has loaded, settled and the browser is idle, or at the first uncaught error. */
  watch: () => void;
  /** Reports an error an error boundary caught. */
  report: (error: unknown) => Promise<void>;
}

/**
 * How long a loaded page is left alone before the SDK is fetched. The moment
 * a page finishes loading is its busiest: it hydrates, draws, and fetches
 * the pages it links. The first idle callback comes in the middle of that,
 * and starting the SDK is the page's longest task (about 100 ms on a slow
 * phone, more than hydration), so it stood right behind the first paint,
 * where Lighthouse counts it as blocking time. Five seconds later the page
 * is at rest. Nothing is lost by waiting: an error starts the SDK at once.
 */
export const SETTLE_DELAY_MS = 5000;
/** The longest the SDK waits for an idle moment once the page has settled. */
const IDLE_TIMEOUT_MS = 5000;

const UNCAUGHT = ['error', 'unhandledrejection'] as const;

/**
 * A server error reaches the browser with a `digest` and its message
 * replaced; `onRequestError` already sent the real one from the server, so
 * sending it again would only spend the free plan's quota.
 */
const reportedByServer = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'digest' in error && typeof error.digest === 'string';

/** The default integration that sends a release-health session for every page view. */
const BROWSER_SESSION = 'BrowserSession';

/**
 * Links to a page whose address holds a token, which a replay records as a
 * blank box with no attributes. The audit page links to its pay page by the
 * token, and a snapshot records an element's `href` as it is: Replay's
 * `maskAttributes` was tried and leaves `href` alone.
 */
const TOKEN_LINKS = ['a[href*="/invoice/"]', 'a[href*="/estimate/"]', 'a[href*="/audit/pay/"]'];

/**
 * Session Replay, masked throughout. It starts on no page whose address
 * holds a token (see `initSdk`): its first snapshot and the page's address
 * skip `beforeAddRecordingEvent`, so the hook only covers a page the
 * session moves on to.
 */
const replay = (sdk: BrowserSdk, getWindow: () => BrowserWindow): SentryIntegration =>
  sdk.replayIntegration({
    maskAllText: true,
    maskAllInputs: true,
    blockAllMedia: true,
    block: TOKEN_LINKS,
    beforeAddRecordingEvent: (event) => (isTokenPage(getWindow().location.pathname) ? null : event),
  });

interface InitDeps {
  dsn: string;
  environment: string;
  getWindow: () => BrowserWindow;
}

/** Starts the SDK it is handed, with the browser's options. */
const initSdk = (sdk: BrowserSdk, { dsn, environment, getWindow }: InitDeps): void => {
  const replays = isTokenPage(getWindow().location.pathname) ? [] : [replay(sdk, getWindow)];

  sdk.init({
    dsn,
    environment,
    dataCollection: DATA_COLLECTION,
    allowUrls: [getWindow().location.origin],
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
    beforeSendLog: dropAll,
    beforeSendMetric: dropAll,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 1,
    integrations: (defaults) => [...defaults.filter(({ name }) => name !== BROWSER_SESSION), ...replays],
  });
  sdk.addEventProcessor(scrubEvent);
};

/**
 * Sentry in the browser, kept off the page's critical path. The SDK is a
 * chunk of its own, fetched only once the page has loaded, has been left
 * to settle (`SETTLE_DELAY_MS`) and the browser is idle, so it costs a
 * visitor's first paint and first seconds nothing. Until then, a
 * listener holds any uncaught error and starts the SDK at once to report
 * it; it lets go as soon as Sentry's own handlers are in place, so nothing
 * is reported twice.
 *
 * Errors only, and a replay only of a session that met one (the free plan
 * holds few), with every word, field and image masked, and nothing at all
 * on a page whose address holds a token. Nothing is sent from another
 * site's script or from a browser extension (`allowUrls`).
 */
export const createBrowserSentry = ({ dsn, environment, load, getWindow }: BrowserSentryDeps): BrowserSentry => {
  let starting: Promise<BrowserSdk | undefined> | undefined;
  const early: unknown[] = [];

  const hold: Listener = ({ error, reason }) => {
    early.push(error ?? reason);
    void start();
  };

  const stopHolding = (): void => {
    const win = getWindow();
    UNCAUGHT.forEach((type) => win.removeEventListener(type, hold));
  };

  const init = async (validDsn: string): Promise<BrowserSdk | undefined> => {
    try {
      const sdk = await load();
      initSdk(sdk, { dsn: validDsn, environment, getWindow });

      return sdk;
    } catch {
      // The chunk did not load (offline, or blocked): the site works the same without it.
      return undefined;
    } finally {
      stopHolding();
    }
  };

  const start = async (): Promise<BrowserSdk | undefined> => {
    if (dsn === undefined) {
      return undefined;
    }

    starting ??= init(dsn).then((sdk) => {
      early.splice(0).forEach((error) => sdk?.captureException(error));
      return sdk;
    });

    return starting;
  };

  // Safari has no idle callback: there the SDK starts when the page has settled.
  const whenIdle = (): void => {
    const win = getWindow();

    if (win.requestIdleCallback === undefined) {
      void start();
      return;
    }

    win.requestIdleCallback(() => void start(), { timeout: IDLE_TIMEOUT_MS });
  };

  const whenSettled = (): void => {
    setTimeout(whenIdle, SETTLE_DELAY_MS);
  };

  const watch = (): void => {
    if (dsn === undefined) {
      return;
    }

    const win = getWindow();
    UNCAUGHT.forEach((type) => win.addEventListener(type, hold));

    if (win.document.readyState === 'complete') {
      whenSettled();
      return;
    }

    win.addEventListener('load', whenSettled);
  };

  const report = async (error: unknown): Promise<void> => {
    if (reportedByServer(error)) {
      return;
    }

    (await start())?.captureException(error);
  };

  return { start, watch, report };
};

/**
 * The site's one Sentry in the browser. `process.env.NEXT_PUBLIC_*` is
 * written into the bundle at build time, so without a DSN the SDK's chunk
 * is built but never fetched.
 */
export const browserSentry = createBrowserSentry({
  dsn: sentryDsn(process.env.NEXT_PUBLIC_SENTRY_DSN),
  environment: sentryEnvironment({ vercelEnv: process.env.NEXT_PUBLIC_VERCEL_ENV, nodeEnv: process.env.NODE_ENV }),
  // Destructured, so webpack keeps only these four of the SDK's exports in the chunk.
  load: async () => {
    const { init, captureException, addEventProcessor, replayIntegration } = await import('@sentry/nextjs');

    return { init, captureException, addEventProcessor, replayIntegration };
  },
  getWindow: () => window,
});
