/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ScriptEnv } from './cli';
import { backupDatabase, type DatabaseCommandPorts, restoreDatabase } from './database-commands';
import type { RunToolResult, VerifyGzipResult } from './mongo-tools';

const LOCAL = 'mongodb://owner:hunter2@localhost:27017/bno';
const REMOTE = 'mongodb+srv://owner:hunter2@cluster0.example.mongodb.net/bno';
const ARCHIVE = '/backups/db/bno-2026-11-08T14-05-33Z.archive.gz';
const CONFIG = '/tmp/bno-mongo-x/tool.yaml';

interface Run {
  bin: string;
  args: readonly string[];
}

interface Recorded {
  ports: DatabaseCommandPorts;
  /** Every line printed, progress and failure alike. */
  lines: string[];
  failures: string[];
  /** Every tool started. */
  runs: Run[];
  /** Each connection string handed to the config file. */
  configured: string[];
  /** Each archive read back. */
  verified: string[];
  /** Each directory made. */
  made: string[];
  /** Each env file asked for. */
  loaded: string[];
}

interface Scenario {
  env?: ScriptEnv | null;
  tool?: RunToolResult;
  gzip?: VerifyGzipResult;
}

const recorded = ({
  env = { DATABASE_URL: LOCAL },
  tool = { kind: 'exited', status: 0 },
  gzip = { ok: true, bytes: 4096 },
}: Scenario = {}): Recorded => {
  const record: Omit<Recorded, 'ports'> = {
    lines: [],
    failures: [],
    runs: [],
    configured: [],
    verified: [],
    made: [],
    loaded: [],
  };

  const ports: DatabaseCommandPorts = {
    loadEnv: async (envFile) => {
      record.loaded.push(envFile);

      return env === null ? { ok: false, error: `Could not read the env file /repo/${envFile}.` } : { ok: true, env };
    },
    withToolConfig: async (url, callback) => {
      record.configured.push(url);

      return callback(CONFIG);
    },
    runTool: async (bin, args) => {
      record.runs.push({ bin, args });

      return tool;
    },
    verifyGzip: async (filePath) => {
      record.verified.push(filePath);

      return gzip;
    },
    makeDir: async (dir) => {
      record.made.push(dir);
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

describe('restoreDatabase', () => {
  it('restores the archive into a database on this machine, with --drop, and exits 0', async () => {
    const run = recorded();

    const code = await restoreDatabase([ARCHIVE], run.ports);

    expect({ code, runs: run.runs, failures: run.failures }).toEqual({
      code: 0,
      runs: [{ bin: 'mongorestore', args: [`--config=${CONFIG}`, `--archive=${ARCHIVE}`, '--gzip', '--drop'] }],
      failures: [],
    });
  });

  it('reads `.env` unless told another file', async () => {
    const byDefault = recorded();
    const named = recorded();

    await restoreDatabase([ARCHIVE], byDefault.ports);
    await restoreDatabase(['--env', '.env.production.local', '--allow-remote', ARCHIVE], named.ports);

    expect({ byDefault: byDefault.loaded, named: named.loaded }).toEqual({
      byDefault: ['.env'],
      named: ['.env.production.local'],
    });
  });

  describe('into a database that is not on this machine', () => {
    // The same env file that backs production up would otherwise restore over it.
    it('refuses without --allow-remote: no tool is started and nothing is read', async () => {
      const run = recorded({ env: { DATABASE_URL: REMOTE } });

      const code = await restoreDatabase([ARCHIVE], run.ports);

      expect({ code, runs: run.runs, configured: run.configured, verified: run.verified }).toEqual({
        code: 1,
        runs: [],
        configured: [],
        verified: [],
      });
    });

    it('says which database it refused and how to mean it', async () => {
      const run = recorded({ env: { DATABASE_URL: REMOTE } });

      await restoreDatabase([ARCHIVE], run.ports);

      expect(run.failures).toEqual([
        expect.stringMatching(/^bno @ cluster0\.example\.mongodb\.net is not on this machine\..*--allow-remote/),
      ]);
    });

    it('restores with --allow-remote', async () => {
      const run = recorded({ env: { DATABASE_URL: REMOTE } });

      const code = await restoreDatabase(['--allow-remote', ARCHIVE], run.ports);

      expect({ code, bins: run.runs.map(({ bin }) => bin) }).toEqual({ code: 0, bins: ['mongorestore'] });
    });

    // One loopback host among several is still a remote replica set.
    it('refuses a host list that is only partly this machine', async () => {
      const run = recorded({ env: { DATABASE_URL: 'mongodb://localhost:27017,db.example.com:27017/bno' } });

      expect({ code: await restoreDatabase([ARCHIVE], run.ports), runs: run.runs }).toEqual({ code: 1, runs: [] });
    });
  });

  it('never prints the connection string, and hands it only to the config file', async () => {
    const run = recorded({ env: { DATABASE_URL: REMOTE } });

    await restoreDatabase(['--allow-remote', ARCHIVE], run.ports);

    expect({
      configured: run.configured,
      printed: run.lines.filter((line) => line.includes('hunter2') || line.includes('owner:')),
      onACommandLine: run.runs.flatMap(({ args }) => args).filter((arg) => arg.includes('hunter2')),
    }).toEqual({ configured: [REMOTE], printed: [], onACommandLine: [] });
  });

  // mongorestore --drop drops a collection before it finds the archive is cut short.
  it('reads the archive back before any tool is started, and stops on one that is not whole', async () => {
    const run = recorded({ gzip: { ok: false, error: 'unexpected end of file' } });

    const code = await restoreDatabase([ARCHIVE], run.ports);

    expect({ code, verified: run.verified, runs: run.runs, failures: run.failures }).toEqual({
      code: 1,
      verified: [ARCHIVE],
      runs: [],
      failures: [`${ARCHIVE} is not a readable gzip archive (unexpected end of file).`],
    });
  });

  it.each([
    ['no archive', []],
    ['two archives', [ARCHIVE, ARCHIVE]],
    ['a flag it does not know', ['--force', ARCHIVE]],
  ])('stops on %s before an env file is read', async (_, argv) => {
    const run = recorded();

    const code = await restoreDatabase(argv, run.ports);

    expect({ code, loaded: run.loaded, runs: run.runs, failed: run.failures.length }).toEqual({
      code: 1,
      loaded: [],
      runs: [],
      failed: 1,
    });
  });

  it('stops on an env file that cannot be read', async () => {
    const run = recorded({ env: null });

    expect({ code: await restoreDatabase([ARCHIVE], run.ports), runs: run.runs, failures: run.failures }).toEqual({
      code: 1,
      runs: [],
      failures: ['Could not read the env file /repo/.env.'],
    });
  });

  it.each([
    ['no DATABASE_URL', {}],
    ['a DATABASE_URL that is not MongoDB', { DATABASE_URL: 'postgres://localhost/bno' }],
    ['a DATABASE_URL that names no database', { DATABASE_URL: 'mongodb://localhost:27017' }],
  ])('stops on %s', async (_, env) => {
    const run = recorded({ env });

    expect({ code: await restoreDatabase([ARCHIVE], run.ports), runs: run.runs }).toEqual({ code: 1, runs: [] });
  });

  it('says how to install the tools when mongorestore is missing', async () => {
    const run = recorded({ tool: { kind: 'missing', message: 'mongorestore is not installed or not on PATH' } });

    expect({ code: await restoreDatabase([ARCHIVE], run.ports), failures: run.failures }).toEqual({
      code: 1,
      failures: [
        'mongorestore is not installed or not on PATH. Install MongoDB Database Tools (brew install mongodb-database-tools).',
      ],
    });
  });

  it('fails when mongorestore does', async () => {
    const run = recorded({ tool: { kind: 'exited', status: 3 } });

    expect({ code: await restoreDatabase([ARCHIVE], run.ports), failures: run.failures }).toEqual({
      code: 1,
      failures: ['mongorestore exited with status 3.'],
    });
  });

  // A collection the archive does not hold is left as it is, and the line says so before anything is dropped.
  it('says what a restore does to the target before it starts, and that it finished', async () => {
    const run = recorded();

    await restoreDatabase([ARCHIVE], run.ports);

    expect(run.lines).toEqual([
      `Restoring ${ARCHIVE} into bno @ localhost:27017 (from .env): each collection in the archive replaces the one there, and a collection the archive does not hold is left as it is`,
      '✔ Restore complete into bno @ localhost:27017',
    ]);
  });
});

describe('backupDatabase', () => {
  const WRITTEN = '/Users/owner/projects/braveneworg/backups/db/bno-2026-11-08T14-05-33Z.archive.gz';

  it('dumps the database to an archive named for it and the instant, and exits 0', async () => {
    const run = recorded();

    const code = await backupDatabase([], run.ports);

    expect({ code, made: run.made, runs: run.runs, configured: run.configured }).toEqual({
      code: 0,
      made: ['/Users/owner/projects/braveneworg/backups/db'],
      runs: [{ bin: 'mongodump', args: [`--config=${CONFIG}`, `--archive=${WRITTEN}`, '--gzip'] }],
      configured: [LOCAL],
    });
  });

  it('writes under BACKUP_DIR when the env file names one', async () => {
    const run = recorded({ env: { DATABASE_URL: LOCAL, BACKUP_DIR: '~/elsewhere' } });

    await backupDatabase([], run.ports);

    expect(run.made).toEqual(['/Users/owner/elsewhere/db']);
  });

  // A remote database is what a backup is for: only the restore asks twice.
  it('backs up a database that is not on this machine without being asked twice', async () => {
    const run = recorded({ env: { DATABASE_URL: REMOTE } });

    expect({ code: await backupDatabase([], run.ports), bins: run.runs.map(({ bin }) => bin) }).toEqual({
      code: 0,
      bins: ['mongodump'],
    });
  });

  it('reads the archive back once the dump is written, and reports its size', async () => {
    const run = recorded();

    await backupDatabase([], run.ports);

    expect({ verified: run.verified, lines: run.lines }).toEqual({
      verified: [WRITTEN],
      lines: [
        `Backing up bno @ localhost:27017 (from .env) to ${WRITTEN}`,
        `✔ Backup complete: ${WRITTEN} (4096 bytes uncompressed)`,
      ],
    });
  });

  it('fails on an archive that does not read back, and says not to rely on it', async () => {
    const run = recorded({ gzip: { ok: false, error: 'the archive decompressed to nothing' } });

    expect({ code: await backupDatabase([], run.ports), failures: run.failures }).toEqual({
      code: 1,
      failures: [
        `The archive did not read back cleanly (the archive decompressed to nothing); do not rely on ${WRITTEN}.`,
      ],
    });
  });

  it('fails when mongodump does, without reading back an archive it cannot trust', async () => {
    const run = recorded({ tool: { kind: 'exited', status: 2 } });

    expect({ code: await backupDatabase([], run.ports), verified: run.verified, failures: run.failures }).toEqual({
      code: 1,
      verified: [],
      failures: [`mongodump exited with status 2; the archive at ${WRITTEN} is not trustworthy.`],
    });
  });

  it('says how to install the tools when mongodump is missing', async () => {
    const run = recorded({ tool: { kind: 'missing', message: 'mongodump is not installed or not on PATH' } });

    expect({ code: await backupDatabase([], run.ports), failures: run.failures }).toEqual({
      code: 1,
      failures: [
        'mongodump is not installed or not on PATH. Install MongoDB Database Tools (brew install mongodb-database-tools).',
      ],
    });
  });

  it('stops on an argument it does not take, before an env file is read', async () => {
    const run = recorded();

    expect({ code: await backupDatabase([ARCHIVE], run.ports), loaded: run.loaded, made: run.made }).toEqual({
      code: 1,
      loaded: [],
      made: [],
    });
  });

  it('stops on an env file that cannot be read, and makes no directory', async () => {
    const run = recorded({ env: null });

    expect({ code: await backupDatabase([], run.ports), made: run.made, runs: run.runs }).toEqual({
      code: 1,
      made: [],
      runs: [],
    });
  });

  it('never prints the connection string', async () => {
    const run = recorded({ env: { DATABASE_URL: REMOTE } });

    await backupDatabase([], run.ports);

    expect(run.lines.filter((line) => line.includes('hunter2'))).toEqual([]);
  });
});
