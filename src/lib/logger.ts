/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { Writable } from 'node:stream';

import { createLogger, format, type Logform, type Logger, transports } from 'winston';

/** What an error line hands the reporter: its message and, if one was logged, the Error. */
export interface ErrorReport {
  readonly message: string;
  readonly error?: Error;
}

/** Where error lines go besides the console: Sentry, once it is started. */
export type ErrorReporter = (report: ErrorReport) => void;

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
 * The reporter is kept on `globalThis`, not in this module. Next bundles
 * this module into the instrumentation and into each route apart, so
 * Sentry's start-up sets it in one copy while a route logs through another;
 * a global is the same in every copy.
 */
declare global {
  var braveNewOrgErrorReporter: ErrorReporter | undefined;
}

/**
 * Hands every error line from now on to `next`, or to nothing when it is
 * `undefined`, in every copy of this module. Sentry's start-up calls it, so
 * this module needs no SDK.
 */
export const reportErrorsTo = (next: ErrorReporter | undefined): void => {
  globalThis.braveNewOrgErrorReporter = next;
};

const reportOf = (info: Logform.TransformableInfo): ErrorReport => {
  const error = Object.values(info).find((value): value is Error => value instanceof Error);

  return error === undefined ? { message: String(info.message) } : { message: String(info.message), error };
};

/**
 * Error lines, as winston hands them over, with the Error itself still in
 * them: the stream transport has no format of its own, so it is given the
 * line untouched. Only the message and the Error are passed on; the other
 * details may hold what a visitor typed, and they stay in the log line.
 */
const errorReports = new Writable({
  objectMode: true,
  write: (info: Logform.TransformableInfo, _encoding, done) => {
    try {
      globalThis.braveNewOrgErrorReporter?.(reportOf(info));
    } catch {
      // A reporter that fails costs the report, never the log line or the caller.
    }

    done();
  },
});

/**
 * The site's one logger for server code. Vercel stores what a function
 * writes to the console as its runtime logs, so the console transport calls
 * console.error, console.warn and console.log by level (`forceConsole`):
 * an error goes to stderr by the method made for it, whichever of the two
 * Vercel takes its level from. Each line is one JSON object, written before
 * the call returns. The console transport formats a copy of the line, so the
 * error transport still holds the Error.
 *
 * Payload's own messages go through Payload's logger, which its config
 * cannot hand to winston.
 */
export const logger: Logger = createLogger({
  level: 'info',
  transports: [
    new transports.Console({
      format: format.combine(errorsAsFields(), format.json()),
      forceConsole: true,
      stderrLevels: ['error'],
      consoleWarnLevels: ['warn'],
    }),
    new transports.Stream({ stream: errorReports, level: 'error' }),
  ],
});
