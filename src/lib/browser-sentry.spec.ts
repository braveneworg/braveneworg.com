/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { type BrowserSdk, type BrowserWindow, createBrowserSentry, SETTLE_DELAY_MS } from './browser-sentry';
import { DATA_COLLECTION, dropAll, scrubBreadcrumb, scrubEvent } from './sentry';

const DSN = 'https://abc123@o4501234.ingest.us.sentry.io/4507654321';
const REPLAY = { name: 'Replay' };

type Listener = (event: { error?: unknown; reason?: unknown }) => void;

interface FakeWindow extends BrowserWindow {
  fire: (type: 'error' | 'unhandledrejection' | 'load', event?: { error?: unknown; reason?: unknown }) => void;
  runIdle: () => void;
  listenerCount: (type: string) => number;
}

const fakeWindow = (): FakeWindow => {
  const listeners = new Map<string, Set<Listener>>();
  const idle: (() => void)[] = [];

  return {
    location: { origin: 'https://www.braveneworg.com', pathname: '/' },
    document: { readyState: 'loading' },
    addEventListener: (type: string, listener: Listener) => {
      listeners.set(type, (listeners.get(type) ?? new Set()).add(listener));
    },
    removeEventListener: (type: string, listener: Listener) => {
      listeners.get(type)?.delete(listener);
    },
    requestIdleCallback: (callback: () => void) => {
      idle.push(callback);
      return idle.length;
    },
    fire: (type, event = {}) => {
      [...(listeners.get(type) ?? [])].forEach((listener) => listener(event));
    },
    runIdle: () => {
      idle.splice(0).forEach((callback) => callback());
    },
    listenerCount: (type) => listeners.get(type)?.size ?? 0,
  };
};

const fakeSdk = () => ({
  init: vi.fn<BrowserSdk['init']>(),
  captureException: vi.fn<BrowserSdk['captureException']>(),
  addEventProcessor: vi.fn<BrowserSdk['addEventProcessor']>(),
  replayIntegration: vi.fn<BrowserSdk['replayIntegration']>(() => REPLAY),
});

const setup = (options: { dsn?: string | undefined } = {}) => {
  const dsn = 'dsn' in options ? options.dsn : DSN;
  const win = fakeWindow();
  const sdk = fakeSdk();
  const load = vi.fn(async () => sdk);
  const sentry = createBrowserSentry({ dsn, environment: 'production', load, getWindow: () => win });

  return { win, sdk, load, sentry };
};

const optionsOf = (sdk: ReturnType<typeof fakeSdk>): Record<string, unknown> => ({ ...sdk.init.mock.calls[0]?.[0] });

describe('createBrowserSentry', () => {
  describe('start', () => {
    it('loads nothing without a DSN', async () => {
      const { load, sentry } = setup({ dsn: undefined });

      await sentry.start();

      expect(load).not.toHaveBeenCalled();
    });

    it('loads the SDK once, however often it is asked', async () => {
      const { load, sentry } = setup();

      await Promise.all([sentry.start(), sentry.start()]);

      expect(load).toHaveBeenCalledTimes(1);
    });

    it('starts Sentry with the DSN and the environment', async () => {
      const { sdk, sentry } = setup();

      await sentry.start();

      expect(optionsOf(sdk)).toMatchObject({ dsn: DSN, environment: 'production' });
    });

    it('collects no personal data', async () => {
      const { sdk, sentry } = setup();

      await sentry.start();

      expect(optionsOf(sdk).dataCollection).toBe(DATA_COLLECTION);
    });

    it("reports only errors from the site's own scripts, not from extensions or other sites", async () => {
      const { sdk, sentry } = setup();

      await sentry.start();

      expect(optionsOf(sdk).allowUrls).toEqual(['https://www.braveneworg.com']);
    });

    it('sends no logs and no metrics', async () => {
      const { sdk, sentry } = setup();

      await sentry.start();

      expect([optionsOf(sdk).beforeSendLog, optionsOf(sdk).beforeSendMetric]).toEqual([dropAll, dropAll]);
    });

    it('sends no traces', async () => {
      const { sdk, sentry } = setup();

      await sentry.start();

      expect(optionsOf(sdk)).not.toHaveProperty('tracesSampleRate');
    });

    it('records a replay only when an error happens', async () => {
      const { sdk, sentry } = setup();

      await sentry.start();

      expect(optionsOf(sdk)).toMatchObject({ replaysSessionSampleRate: 0, replaysOnErrorSampleRate: 1 });
    });

    it('masks all text and inputs and blocks all media in a replay', async () => {
      const { sdk, sentry } = setup();

      await sentry.start();

      expect(sdk.replayIntegration).toHaveBeenCalledWith(
        expect.objectContaining({ maskAllText: true, maskAllInputs: true, blockAllMedia: true })
      );
    });

    it('adds the replay integration and drops the session one, which would count every page view', async () => {
      const { sdk, sentry } = setup();

      await sentry.start();
      const integrations = optionsOf(sdk).integrations as (defaults: { name: string }[]) => { name: string }[];

      expect(integrations([{ name: 'BrowserSession' }, { name: 'Dedupe' }])).toEqual([{ name: 'Dedupe' }, REPLAY]);
    });

    // A replay's first snapshot and its page address skip `beforeAddRecordingEvent`: the token went out with them.
    it('starts no replay on a page whose address holds a token', async () => {
      const { sdk, sentry, win } = setup();
      win.location.pathname = '/invoice/s3cr3t';

      await sentry.start();
      const integrations = optionsOf(sdk).integrations as (defaults: { name: string }[]) => { name: string }[];

      expect([integrations([{ name: 'Dedupe' }]), sdk.replayIntegration.mock.calls.length]).toEqual([
        [{ name: 'Dedupe' }],
        0,
      ]);
    });

    // The audit page links to its pay page by the token, and a snapshot records an element's attributes as they are.
    it('blocks every link to a page whose address holds a token in a replay', async () => {
      const { sdk, sentry } = setup();

      await sentry.start();

      expect(sdk.replayIntegration).toHaveBeenCalledWith(
        expect.objectContaining({
          block: ['a[href*="/invoice/"]', 'a[href*="/estimate/"]', 'a[href*="/audit/pay/"]'],
        })
      );
    });

    it('scrubs every error before it is sent', async () => {
      const { sdk, sentry } = setup();

      await sentry.start();

      expect(optionsOf(sdk).beforeSend).toBe(scrubEvent);
    });

    it('scrubs every breadcrumb', async () => {
      const { sdk, sentry } = setup();

      await sentry.start();

      expect(optionsOf(sdk).beforeBreadcrumb).toBe(scrubBreadcrumb);
    });

    it('scrubs every other kind of event too, replays included', async () => {
      const { sdk, sentry } = setup();

      await sentry.start();

      expect(sdk.addEventProcessor).toHaveBeenCalledWith(scrubEvent);
    });

    it('records nothing for a replay on a page whose address holds a token', async () => {
      const { sdk, sentry, win } = setup();
      await sentry.start();
      const [{ beforeAddRecordingEvent }] = sdk.replayIntegration.mock.calls[0] as [
        { beforeAddRecordingEvent: (event: object) => object | null },
      ];
      win.location.pathname = '/invoice/s3cr3t';

      expect(beforeAddRecordingEvent({ type: 3 })).toBeNull();
    });

    it('records a replay event on any other page', async () => {
      const { sdk, sentry } = setup();
      await sentry.start();
      const [{ beforeAddRecordingEvent }] = sdk.replayIntegration.mock.calls[0] as [
        { beforeAddRecordingEvent: (event: object) => object | null },
      ];

      expect(beforeAddRecordingEvent({ type: 3 })).toEqual({ type: 3 });
    });

    it('answers nothing when the SDK fails to load', async () => {
      const win = fakeWindow();
      const sentry = createBrowserSentry({
        dsn: DSN,
        environment: 'production',
        load: async () => Promise.reject(new Error('chunk failed')),
        getWindow: () => win,
      });

      await expect(sentry.start()).resolves.toBeUndefined();
    });
  });

  describe('watch', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('loads nothing without a DSN', () => {
      const { win, load, sentry } = setup({ dsn: undefined });

      sentry.watch();
      win.fire('load');
      vi.advanceTimersByTime(SETTLE_DELAY_MS);
      win.runIdle();

      expect(load).not.toHaveBeenCalled();
    });

    it('waits for the page to load', () => {
      const { load, sentry } = setup();

      sentry.watch();

      expect(load).not.toHaveBeenCalled();
    });

    // The moment a page finishes loading is its busiest: it hydrates, draws
    // and fetches the pages it links. Starting the SDK then put the page's
    // longest task right behind its first paint.
    it('leaves the page alone while it settles after loading', () => {
      const { win, load, sentry } = setup();

      sentry.watch();
      win.fire('load');
      vi.advanceTimersByTime(SETTLE_DELAY_MS - 1);
      win.runIdle();

      expect(load).not.toHaveBeenCalled();
    });

    it('waits for the browser to be idle once the page has settled', () => {
      const { win, load, sentry } = setup();

      sentry.watch();
      win.fire('load');
      vi.advanceTimersByTime(SETTLE_DELAY_MS);

      expect(load).not.toHaveBeenCalled();
    });

    it('loads the SDK once the page has settled and the browser is idle', () => {
      const { win, load, sentry } = setup();

      sentry.watch();
      win.fire('load');
      vi.advanceTimersByTime(SETTLE_DELAY_MS);
      win.runIdle();

      expect(load).toHaveBeenCalledTimes(1);
    });

    it('lets a page that has already loaded settle too', () => {
      const { win, load, sentry } = setup();
      win.document.readyState = 'complete';

      sentry.watch();
      win.runIdle();

      expect(load).not.toHaveBeenCalled();
    });

    it('loads the SDK on a page that had already loaded, once it has settled and the browser is idle', () => {
      const { win, load, sentry } = setup();
      win.document.readyState = 'complete';

      sentry.watch();
      vi.advanceTimersByTime(SETTLE_DELAY_MS);
      win.runIdle();

      expect(load).toHaveBeenCalledTimes(1);
    });

    // Safari has no idle callback: there the SDK starts when the page has settled.
    it('starts once the page has settled where there is no idle callback', () => {
      const { win, load, sentry } = setup();
      win.requestIdleCallback = undefined;
      win.document.readyState = 'complete';

      sentry.watch();
      vi.advanceTimersByTime(SETTLE_DELAY_MS);

      expect(load).toHaveBeenCalledTimes(1);
    });

    it('starts nothing before then where there is no idle callback', () => {
      const { win, load, sentry } = setup();
      win.requestIdleCallback = undefined;
      win.document.readyState = 'complete';

      sentry.watch();
      vi.advanceTimersByTime(SETTLE_DELAY_MS - 1);

      expect(load).not.toHaveBeenCalled();
    });

    // An error cannot wait for a quiet moment: it starts the SDK at once.
    it('starts at once for an error thrown while the page settles', () => {
      const { win, load, sentry } = setup();

      sentry.watch();
      win.fire('load');
      win.fire('error', { error: new Error('early') });

      expect(load).toHaveBeenCalledTimes(1);
    });

    it('reports an error thrown before the SDK loaded', async () => {
      const { win, sdk, sentry } = setup();
      const error = new Error('early');

      sentry.watch();
      win.fire('error', { error });
      await sentry.start();

      expect(sdk.captureException).toHaveBeenCalledWith(error);
    });

    it('reports a promise rejected before the SDK loaded', async () => {
      const { win, sdk, sentry } = setup();
      const reason = new Error('early rejection');

      sentry.watch();
      win.fire('unhandledrejection', { reason });
      await sentry.start();

      expect(sdk.captureException).toHaveBeenCalledWith(reason);
    });

    it("stops listening once Sentry is started, so its own handlers don't report twice", async () => {
      const { win, sentry } = setup();

      sentry.watch();
      await sentry.start();

      expect(win.listenerCount('error') + win.listenerCount('unhandledrejection')).toBe(0);
    });
  });

  describe('report', () => {
    it('reports an error caught by an error boundary', async () => {
      const { sdk, sentry } = setup();
      const error = new Error('boundary');

      await sentry.report(error);

      expect(sdk.captureException).toHaveBeenCalledWith(error);
    });

    it('does not report an error the server already reported', async () => {
      const { sdk, sentry } = setup();
      const error = Object.assign(new Error('server'), { digest: '12345' });

      await sentry.report(error);

      expect(sdk.captureException).not.toHaveBeenCalled();
    });

    it('does nothing without a DSN', async () => {
      const { load, sentry } = setup({ dsn: undefined });

      await sentry.report(new Error('x'));

      expect(load).not.toHaveBeenCalled();
    });
  });
});
