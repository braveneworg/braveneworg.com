/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { FieldErrors, FieldValues } from 'react-hook-form';

/**
 * One message per field: the browser-side check wins, then whatever the
 * server returned (the only source when JavaScript is off).
 */
export const mergeFieldErrors = <TInput extends FieldValues>(
  client: FieldErrors<TInput>,
  server: Partial<Record<string, string>> = {}
): Map<string, string> => {
  const merged = new Map<string, string>(
    Object.entries(server).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
  );

  Object.entries(client).forEach(([field, error]) => {
    if (typeof error?.message === 'string') {
      merged.set(field, error.message);
    }
  });

  return merged;
};
