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
