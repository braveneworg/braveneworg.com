import 'server-only';

import { createLogger, format, type Logform, type Logger, transports } from 'winston';

interface LoggedError {
  readonly name: string;
  readonly message: string;
  readonly stack?: string;
}

const loggedError = ({ name, message, stack }: Error): LoggedError => ({ name, message, stack });

/**
 * JSON.stringify writes an Error as `{}`, because its fields are not
 * enumerable. Every Error among a line's details is written as its name,
 * message and stack instead.
 */
const errorsAsFields = format((info: Logform.TransformableInfo): Logform.TransformableInfo =>
  Object.assign(
    info,
    Object.fromEntries(
      Object.entries(info).flatMap(([key, value]) => (value instanceof Error ? [[key, loggedError(value)]] : []))
    )
  )
);

/**
 * The site's one logger for server code. Vercel stores what a function
 * writes to the console as its runtime logs, and reads each line's level
 * from the console method that wrote it, so the transport calls
 * console.error, console.warn and console.log (`forceConsole`) rather than
 * writing to the streams. Each line is one JSON object, written before the
 * call returns.
 *
 * Payload's own messages go through Payload's logger, which its config
 * cannot hand to winston.
 */
export const logger: Logger = createLogger({
  level: 'info',
  format: format.combine(errorsAsFields(), format.json()),
  transports: [
    new transports.Console({
      forceConsole: true,
      stderrLevels: ['error'],
      consoleWarnLevels: ['warn'],
    }),
  ],
});
