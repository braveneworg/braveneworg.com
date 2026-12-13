/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { logger } from '@/lib/logger';

/** What names the write in the log: the id, number or address of what was stored. */
type WriteDetails = Readonly<Record<string, string>>;

/**
 * The emails that follow a write. What was stored is the truth and an email
 * never undoes it: every send is waited for, each one that failed is logged
 * with its error under `failure` and the write's details, and nothing is
 * thrown. The answer is whether every email went, for a caller whose words
 * to the owner depend on it.
 */
export const emailsAfterWrite = async (
  failure: string,
  details: WriteDetails,
  ...sends: Promise<void>[]
): Promise<boolean> => {
  const failed = (await Promise.allSettled(sends)).filter((send) => send.status === 'rejected');

  failed.forEach(({ reason }) => {
    logger.error(failure, { err: reason, ...details });
  });

  return failed.length === 0;
};
