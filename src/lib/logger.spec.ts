import type { Logger } from 'winston';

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

  // Winston binds the console's methods when the logger is made, so the
  // spies have to exist before the module is loaded.
  beforeAll(async () => {
    ({ logger } = await import('./logger'));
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
});
