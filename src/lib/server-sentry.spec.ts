import { DATA_COLLECTION, dropAll, scrubBreadcrumb, scrubEvent } from './sentry';
import { type ServerSentry, startServerSentry } from './server-sentry';

const DSN = 'https://abc123@o4501234.ingest.us.sentry.io/4507654321';

const PINO = { name: 'Pino' };
const HTTP = { name: 'Http' };

const fakeSentry = () => ({
  init: vi.fn<ServerSentry['init']>(),
  pinoIntegration: vi.fn<ServerSentry['pinoIntegration']>(() => PINO),
  httpIntegration: vi.fn<ServerSentry['httpIntegration']>(() => HTTP),
});

const optionsOf = (sentry: ReturnType<typeof fakeSentry>): Record<string, unknown> => ({
  ...sentry.init.mock.calls[0]?.[0],
});

describe('startServerSentry', () => {
  it('does not start Sentry without a DSN', () => {
    const sentry = fakeSentry();

    startServerSentry(sentry, {});

    expect(sentry.init).not.toHaveBeenCalled();
  });

  it('does not start Sentry with a malformed DSN', () => {
    const sentry = fakeSentry();

    startServerSentry(sentry, { NEXT_PUBLIC_SENTRY_DSN: 'nope' });

    expect(sentry.init).not.toHaveBeenCalled();
  });

  it('starts Sentry with the DSN', () => {
    const sentry = fakeSentry();

    startServerSentry(sentry, { NEXT_PUBLIC_SENTRY_DSN: DSN });

    expect(optionsOf(sentry).dsn).toBe(DSN);
  });

  it("names Vercel's environment", () => {
    const sentry = fakeSentry();

    startServerSentry(sentry, { NEXT_PUBLIC_SENTRY_DSN: DSN, VERCEL_ENV: 'production', NODE_ENV: 'production' });

    expect(optionsOf(sentry).environment).toBe('production');
  });

  it('collects no personal data', () => {
    const sentry = fakeSentry();

    startServerSentry(sentry, { NEXT_PUBLIC_SENTRY_DSN: DSN });

    expect(optionsOf(sentry).dataCollection).toBe(DATA_COLLECTION);
  });

  it('sends no traces, which the free plan would run out of', () => {
    const sentry = fakeSentry();

    startServerSentry(sentry, { NEXT_PUBLIC_SENTRY_DSN: DSN });

    expect(optionsOf(sentry)).not.toHaveProperty('tracesSampleRate');
  });

  it('sends no logs and no metrics', () => {
    const sentry = fakeSentry();

    startServerSentry(sentry, { NEXT_PUBLIC_SENTRY_DSN: DSN });

    expect([optionsOf(sentry).beforeSendLog, optionsOf(sentry).beforeSendMetric]).toEqual([dropAll, dropAll]);
  });

  it('scrubs every event before it is sent', () => {
    const sentry = fakeSentry();

    startServerSentry(sentry, { NEXT_PUBLIC_SENTRY_DSN: DSN });

    expect(optionsOf(sentry).beforeSend).toBe(scrubEvent);
  });

  it('scrubs every breadcrumb as it is recorded', () => {
    const sentry = fakeSentry();

    startServerSentry(sentry, { NEXT_PUBLIC_SENTRY_DSN: DSN });

    expect(optionsOf(sentry).beforeBreadcrumb).toBe(scrubBreadcrumb);
  });

  it("reports Payload's error logs as errors and sends none of its logs as logs", () => {
    const sentry = fakeSentry();

    startServerSentry(sentry, { NEXT_PUBLIC_SENTRY_DSN: DSN });

    expect(sentry.pinoIntegration).toHaveBeenCalledWith({ error: { levels: ['error', 'fatal'] }, log: { levels: [] } });
  });

  it('counts no session for each request, which would count every page view', () => {
    const sentry = fakeSentry();

    startServerSentry(sentry, { NEXT_PUBLIC_SENTRY_DSN: DSN });

    expect(sentry.httpIntegration).toHaveBeenCalledWith({ sessions: false });
  });

  // The default request integration is replaced, not doubled, and the process session is dropped.
  it('keeps the defaults but the process session and the request one, and adds its own two', () => {
    const sentry = fakeSentry();

    startServerSentry(sentry, { NEXT_PUBLIC_SENTRY_DSN: DSN });
    const integrations = optionsOf(sentry).integrations as (defaults: { name: string }[]) => { name: string }[];

    expect(integrations([{ name: 'ProcessSession' }, { name: 'Http' }, { name: 'Dedupe' }])).toEqual([
      { name: 'Dedupe' },
      HTTP,
      PINO,
    ]);
  });
});
