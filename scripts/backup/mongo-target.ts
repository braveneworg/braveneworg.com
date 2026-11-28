/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * What a MongoDB connection string names, without its credentials. The backup
 * scripts log and name files by this, never by the connection string itself.
 * Pure: no IO, nothing from `process`.
 */

/** The parts of a connection string the scripts are allowed to show. */
export interface MongoTarget {
  /** The database the string names; backups are named after it. */
  database: string;
  /** Every `host[:port]` in the string, in order. */
  hosts: readonly string[];
  /** True when every host is a loopback address. */
  isLocal: boolean;
  /** `<database> @ <hosts>`, safe for a log line. */
  label: string;
}

export type ParseMongoTargetResult = { ok: true; target: MongoTarget } | { ok: false; error: string };

const SCHEMES = ['mongodb://', 'mongodb+srv://'];

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

const isLoopback = (hostWithPort: string): boolean => {
  // An IPv6 literal keeps its brackets; the port follows the closing one.
  const host = hostWithPort.startsWith('[')
    ? hostWithPort.slice(0, hostWithPort.indexOf(']') + 1)
    : hostWithPort.split(':')[0];

  return LOOPBACK_HOSTS.has(host ?? '');
};

/** Everything after the scheme and before `?`, split at the first `/` into hosts and database. */
const splitAuthority = (rest: string): { authority: string; database: string } => {
  const [beforeQuery = ''] = rest.split('?', 1);
  const slash = beforeQuery.indexOf('/');

  return slash === -1
    ? { authority: beforeQuery, database: '' }
    : { authority: beforeQuery.slice(0, slash), database: beforeQuery.slice(slash + 1) };
};

/** Parse a `mongodb://` or `mongodb+srv://` string into what may be logged. */
export const parseMongoTarget = (url: string): ParseMongoTargetResult => {
  const scheme = SCHEMES.find((candidate) => url.startsWith(candidate));

  if (scheme === undefined) {
    return {
      ok: false,
      error: 'DATABASE_URL is not a MongoDB connection string (expected mongodb:// or mongodb+srv://).',
    };
  }

  const { authority, database } = splitAuthority(url.slice(scheme.length));
  // Credentials, when present, end at the last `@` before the host list.
  const hostList = authority.slice(authority.lastIndexOf('@') + 1);
  const hosts = hostList.split(',').filter((host) => host.length > 0);

  if (database.length === 0) {
    return {
      ok: false,
      error: 'DATABASE_URL names no database; the backup is named after the database, so one is required.',
    };
  }

  return {
    ok: true,
    target: {
      database,
      hosts,
      isLocal: hosts.every(isLoopback),
      label: `${database} @ ${hosts.join(',')}`,
    },
  };
};
