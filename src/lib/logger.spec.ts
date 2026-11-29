/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Logger } from 'winston';

import type { ErrorReporter } from './logger';

vi.mock('server-only', () => ({}));

interface LoggedLine {
  readonly level: string;
  readonly message: string;
  readonly [key: string]: unknown;
}

/** The one line a console method was given, read back as the JSON Vercel stores. */
const lineFrom = (spy: { mock: { calls: unknown[][] } }): LoggedLine => {
  const [[line]] = spy.mock.calls;

  return JSON.parse(String(line)) as LoggedLine;
};

describe('logger', () => {
  const spies = {
    error: vi.spyOn(console, 'error').mockImplementation(() => undefined),
    warn: vi.spyOn(console, 'warn').mockImplementation(() => undefined),
    log: vi.spyOn(console, 'log').mockImplementation(() => undefined),
  };
  let logger: Logger;
  let reportErrorsTo: (reporter: ErrorReporter | undefined) => void;

  // Winston binds the console's methods when the logger is made, so the
  // spies have to exist before the module is loaded.
  beforeAll(async () => {
    ({ logger, reportErrorsTo } = await import('./logger'));
  });

  afterEach(() => {
    reportErrorsTo(undefined);
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  // Vercel reads a line's level from the console method that wrote it.
  it('writes an error through console.error, as one JSON line', () => {
    logger.error('Stripe webhook failed', { eventId: 'evt_1' });

    expect(lineFrom(spies.error)).toEqual({
      level: 'error',
      message: 'Stripe webhook failed',
      eventId: 'evt_1',
    });
  });

  it('writes a warning through console.warn', () => {
    logger.warn('Session names no document', { sessionId: 'cs_1' });

    expect(lineFrom(spies.warn)).toEqual({
      level: 'warn',
      message: 'Session names no document',
      sessionId: 'cs_1',
    });
  });

  it('writes info through console.log', () => {
    logger.info('Started');

    expect(lineFrom(spies.log)).toEqual({ level: 'info', message: 'Started' });
  });

  // A function can be frozen once it answers, so nothing waits for a tick.
  it('has written the line before the call returns', () => {
    logger.error('At once');

    expect(spies.error).toHaveBeenCalledTimes(1);
  });

  // JSON.stringify writes an Error as {}, which says nothing.
  it('keeps an error’s name, message and stack', () => {
    const error = new TypeError('Mongo: down');

    logger.error('Recording failed', { err: error });

    expect(lineFrom(spies.error).err).toEqual({
      name: 'TypeError',
      message: 'Mongo: down',
      stack: error.stack,
    });
  });

  it('writes a thrown value that is not an Error as it is', () => {
    logger.error('Recording failed', { err: 'timeout' });

    expect(lineFrom(spies.error).err).toBe('timeout');
  });

  it('writes nothing below info', () => {
    logger.debug('Noise');

    expect(Object.values(spies).map((spy) => spy.mock.calls.length)).toEqual([0, 0, 0]);
  });

  // Sentry is handed every error line, the way its pino integration was.
  describe('with an error reporter', () => {
    const reporter = vi.fn<ErrorReporter>();

    beforeEach(() => {
      reportErrorsTo(reporter);
    });

    it('hands it the message and the Error itself, before the call returns', () => {
      const error = new Error('Mongo: down');

      logger.error('Stripe webhook failed', { err: error, eventId: 'evt_1' });

      expect(reporter.mock.calls).toEqual([[{ message: 'Stripe webhook failed', error }]]);
    });

    // The details may hold what a visitor typed; they stay in the log line.
    it('hands it none of the other details', () => {
      logger.error('Contact message not sent', { err: new Error('Resend: down'), message: 'Hello' });

      expect(Object.keys(reporter.mock.calls[0]?.[0] ?? {})).toEqual(['message', 'error']);
    });

    it('hands it the message alone when no Error was logged', () => {
      logger.error('Promo code requested, but no code is offered', { email: 'pat@example.com' });

      expect(reporter.mock.calls).toEqual([[{ message: 'Promo code requested, but no code is offered' }]]);
    });

    it('hands it no warning and no info', () => {
      logger.warn('Session names no document');
      logger.info('Started');

      expect(reporter.mock.calls).toEqual([]);
    });

    it('still writes the line, with the error’s fields, to the console', () => {
      const error = new TypeError('Mongo: down');

      logger.error('Recording failed', { err: error });

      expect(lineFrom(spies.error).err).toEqual({ name: 'TypeError', message: 'Mongo: down', stack: error.stack });
    });

    // A reporter that fails must not take the log line or the caller with it.
    it('still writes the line when the reporter throws', () => {
      reporter.mockImplementationOnce(() => {
        throw new Error('Sentry: down');
      });

      expect(() => logger.error('Recording failed')).not.toThrow();
      expect(spies.error).toHaveBeenCalledTimes(1);
    });
  });

  it('hands nothing on once the reporter is taken away', () => {
    const reporter = vi.fn<ErrorReporter>();

    reportErrorsTo(reporter);
    reportErrorsTo(undefined);
    logger.error('Recording failed');

    expect(reporter.mock.calls).toEqual([]);
  });

  // Next bundles this module into the instrumentation and into each route
  // apart, so Sentry sets the reporter in one copy and a route logs through
  // another.
  it('hands error lines to a reporter set through another copy of the module', async () => {
    const reporter = vi.fn<ErrorReporter>();

    vi.resetModules();
    const other = await import('./logger');
    other.reportErrorsTo(reporter);
    logger.error('Recording failed');
    other.reportErrorsTo(undefined);

    expect(reporter.mock.calls).toEqual([[{ message: 'Recording failed' }]]);
  });
});
