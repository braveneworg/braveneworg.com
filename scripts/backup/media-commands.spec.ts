/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ScriptEnv } from './cli';
import type { BackupMediaResult, MediaManifest, RestoreMediaResult } from './media-archive';
import { backupMediaStore, type MediaCommandPorts, restoreMediaStore } from './media-commands';

const ARCHIVE = '/backups/media/media-production-2026-11-08T14-05-33Z.tar.gz';
const TOKEN = 'token-of-the-production-store';
const ENV: ScriptEnv = { BLOB_PROD_READ_WRITE_TOKEN: TOKEN, BLOB_PROD_STORE_ID: 'store_AbC123' };

const manifest = (fields: Partial<MediaManifest> = {}): MediaManifest =>
  ({
    complete: true,
    files: [{ pathname: 'media/a.webp' }, { pathname: 'media/b.webp' }],
    failures: [],
    ...fields,
  }) as MediaManifest;

interface Recorded {
  ports: MediaCommandPorts;
  lines: string[];
  failures: string[];
  backups: unknown[];
  restores: unknown[];
  loaded: string[];
}

interface Scenario {
  env?: ScriptEnv | null;
  /** The store the token says it belongs to. */
  tokenStore?: string | undefined;
  backedUp?: BackupMediaResult;
  restored?: RestoreMediaResult;
}

const recorded = (scenario: Scenario = {}): Recorded => {
  const {
    env = ENV,
    backedUp = { archivePath: ARCHIVE, manifest: manifest() },
    restored = { ok: true, uploaded: 2, skipped: 5 },
  } = scenario;
  const tokenStore = 'tokenStore' in scenario ? scenario.tokenStore : 'abc123';
  const record: Omit<Recorded, 'ports'> = { lines: [], failures: [], backups: [], restores: [], loaded: [] };

  const ports: MediaCommandPorts = {
    loadEnv: async (envFile) => {
      record.loaded.push(envFile);

      return env === null ? { ok: false, error: `Could not read the env file /repo/${envFile}.` } : { ok: true, env };
    },
    storeIdOf: () => tokenStore,
    backup: async (options) => {
      record.backups.push(options);

      return backedUp;
    },
    restore: async (options) => {
      record.restores.push(options);

      return restored;
    },
    homedir: '/Users/owner',
    now: new Date('2026-11-08T14:05:33.412Z'),
    out: {
      info: (message) => {
        record.lines.push(message);
      },
      error: (message) => {
        record.lines.push(message);
        record.failures.push(message);
      },
      detail: (message) => {
        record.lines.push(message);
      },
    },
  };

  return { ...record, ports };
};

describe('restoreMediaStore', () => {
  it('uploads what the production store lacks, and exits 0', async () => {
    const run = recorded();

    const code = await restoreMediaStore([ARCHIVE], run.ports);

    expect({ code, restores: run.restores, lines: run.lines }).toEqual({
      code: 0,
      restores: [{ token: TOKEN, archivePath: ARCHIVE, overwrite: false }],
      lines: [
        `Restoring ${ARCHIVE} into the production media store (from .env), skipping files it already has`,
        '✔ Restore complete: 2 uploaded, 5 skipped',
      ],
    });
  });

  // Overwriting replaces what the live site serves.
  it('refuses to overwrite without --allow-production: nothing is uploaded', async () => {
    const run = recorded();

    const code = await restoreMediaStore(['--overwrite', ARCHIVE], run.ports);

    expect({ code, restores: run.restores, failures: run.failures }).toEqual({
      code: 1,
      restores: [],
      failures: [expect.stringContaining('--allow-production')],
    });
  });

  it('overwrites when both flags are given, and says so first', async () => {
    const run = recorded();

    const code = await restoreMediaStore(['--overwrite', '--allow-production', ARCHIVE], run.ports);

    expect({ code, restores: run.restores, first: run.lines[0] }).toEqual({
      code: 0,
      restores: [{ token: TOKEN, archivePath: ARCHIVE, overwrite: true }],
      first: `Restoring ${ARCHIVE} into the production media store (from .env), overwriting`,
    });
  });

  // --allow-production alone changes nothing: an ordinary restore only adds.
  it('does not overwrite on --allow-production alone', async () => {
    const run = recorded();

    await restoreMediaStore(['--allow-production', ARCHIVE], run.ports);

    expect(run.restores).toEqual([{ token: TOKEN, archivePath: ARCHIVE, overwrite: false }]);
  });

  // A token pasted from another store is refused before anything is uploaded.
  it.each([
    ['a token of another store', { tokenStore: 'zzz999' }],
    ['a token that is no Blob token', { tokenStore: undefined }],
    ['no token', { env: { BLOB_PROD_STORE_ID: 'store_AbC123' } }],
    ['no store id', { env: { BLOB_PROD_READ_WRITE_TOKEN: TOKEN } }],
    ['an env file that cannot be read', { env: null }],
  ] as const)('stops on %s, and uploads nothing', async (_, scenario) => {
    const run = recorded(scenario);

    const code = await restoreMediaStore(['--overwrite', '--allow-production', ARCHIVE], run.ports);

    expect({ code, restores: run.restores, failed: run.failures.length }).toEqual({ code: 1, restores: [], failed: 1 });
  });

  it('names the env file a bad store came from, and never the token', async () => {
    const run = recorded({ tokenStore: 'zzz999' });

    await restoreMediaStore(['--env', '.env.production.local', ARCHIVE], run.ports);

    expect({
      failures: run.failures,
      leaked: run.lines.filter((line) => line.includes(TOKEN)),
    }).toEqual({ failures: [expect.stringMatching(/^\.env\.production\.local: /)], leaked: [] });
  });

  it('stops on no archive before an env file is read', async () => {
    const run = recorded();

    expect({ code: await restoreMediaStore([], run.ports), loaded: run.loaded }).toEqual({ code: 1, loaded: [] });
  });

  it('fails with what the restore found wrong with the archive', async () => {
    const run = recorded({ restored: { ok: false, error: 'media/a.webp (hash mismatch)' } });

    expect({ code: await restoreMediaStore([ARCHIVE], run.ports), failures: run.failures }).toEqual({
      code: 1,
      failures: ['media/a.webp (hash mismatch)'],
    });
  });
});

describe('backupMediaStore', () => {
  it('backs up the production store under the backup folder, and exits 0', async () => {
    const run = recorded();

    const code = await backupMediaStore([], run.ports);

    expect({ code, backups: run.backups, lines: run.lines }).toEqual({
      code: 0,
      backups: [
        {
          token: TOKEN,
          environment: 'production',
          backupDir: '/Users/owner/projects/braveneworg/backups',
          now: new Date('2026-11-08T14:05:33.412Z'),
        },
      ],
      lines: ['Backing up the production media store (from .env)', `✔ Backup complete: 2 files in ${ARCHIVE}`],
    });
  });

  // A run with any failed download does not count as a backup.
  it('exits 1 on an incomplete backup, naming each file that failed and what was kept', async () => {
    const run = recorded({
      backedUp: {
        archivePath: '/backups/media/media-production-incomplete.tar.gz',
        manifest: manifest({
          complete: false,
          failures: [{ pathname: 'media/c.webp', url: 'https://blob.example/media/c.webp', error: 'HTTP 503' }],
        }),
      },
    });

    const code = await backupMediaStore([], run.ports);

    expect({ code, lines: run.lines.slice(1) }).toEqual({
      code: 1,
      lines: [
        '✖ media/c.webp: HTTP 503',
        '1 of 3 files failed; kept the rest as /backups/media/media-production-incomplete.tar.gz',
      ],
    });
  });

  it.each([
    ['a token of another store', { tokenStore: 'zzz999' }],
    ['no token', { env: {} }],
    ['an env file that cannot be read', { env: null }],
  ] as const)('stops on %s, and lists nothing', async (_, scenario) => {
    const run = recorded(scenario);

    expect({ code: await backupMediaStore([], run.ports), backups: run.backups }).toEqual({ code: 1, backups: [] });
  });

  it('stops on an argument it does not take, before an env file is read', async () => {
    const run = recorded();

    expect({ code: await backupMediaStore([ARCHIVE], run.ports), loaded: run.loaded }).toEqual({
      code: 1,
      loaded: [],
    });
  });
});
