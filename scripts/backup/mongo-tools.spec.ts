/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

import { dumpArgs, restoreArgs, runTool, verifyGzip, withToolConfig } from './mongo-tools';

const URL = 'mongodb://owner:hunter2@localhost:27017/bno';

describe('dumpArgs and restoreArgs', () => {
  it('passes the connection string only through the config file', () => {
    const args = dumpArgs({ configPath: '/tmp/c.yaml', archivePath: '/b/db/bno.archive.gz' });

    expect(args).toEqual(['--config=/tmp/c.yaml', '--archive=/b/db/bno.archive.gz', '--gzip']);
  });

  // A collection the archive does not hold is not dropped: `--drop` reaches only what is restored.
  it('restores with --drop, so each collection in the archive replaces the one in the target', () => {
    expect(restoreArgs({ configPath: '/tmp/c.yaml', archivePath: '/b/db/bno.archive.gz' })).toEqual([
      '--config=/tmp/c.yaml',
      '--archive=/b/db/bno.archive.gz',
      '--gzip',
      '--drop',
    ]);
  });
});

describe('withToolConfig', () => {
  it('writes the uri to an owner-only file for the duration of the callback and removes it after', async () => {
    let seenPath = '';
    let seenMode = 0;
    let seenBody = '';

    await withToolConfig(URL, async (configPath) => {
      seenPath = configPath;
      seenMode = statSync(configPath).mode & 0o777;
      seenBody = readFileSync(configPath, 'utf-8');
    });

    expect(seenMode).toBe(0o600);
    expect(seenBody).toBe(`uri: ${JSON.stringify(URL)}\n`);
    expect(existsSync(seenPath)).toBe(false);
  });

  it('removes the file even when the callback throws', async () => {
    let seenPath = '';

    await expect(
      withToolConfig(URL, async (configPath) => {
        seenPath = configPath;
        throw new Error('boom');
      })
    ).rejects.toThrow('boom');

    expect(existsSync(seenPath)).toBe(false);
  });
});

describe('runTool', () => {
  it('resolves with the exit status of the tool', async () => {
    await expect(runTool('sh', ['-c', 'exit 3'])).resolves.toEqual({ kind: 'exited', status: 3 });
    await expect(runTool('sh', ['-c', 'exit 0'])).resolves.toEqual({ kind: 'exited', status: 0 });
  });

  it('reports a tool that is not installed instead of throwing', async () => {
    await expect(runTool('definitely-not-a-binary-bno', [])).resolves.toEqual({
      kind: 'missing',
      message: expect.stringContaining('definitely-not-a-binary-bno'),
    });
  });
});

describe('verifyGzip', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'verify-gzip-'));
  });

  afterEach(() => {
    rmSync(dir, { force: true, recursive: true });
  });

  it('accepts a complete gzip stream and reports the decompressed size', async () => {
    const file = path.join(dir, 'ok.gz');
    writeFileSync(file, gzipSync(Buffer.from('hello backup')));

    await expect(verifyGzip(file)).resolves.toEqual({ ok: true, bytes: 12 });
  });

  it('rejects a truncated stream', async () => {
    const whole = gzipSync(Buffer.from('x'.repeat(10_000)));
    const file = path.join(dir, 'cut.gz');
    writeFileSync(file, whole.subarray(0, whole.length - 8));

    await expect(verifyGzip(file)).resolves.toMatchObject({ ok: false });
  });

  it('rejects an empty file', async () => {
    const file = path.join(dir, 'empty.gz');
    writeFileSync(file, '');

    await expect(verifyGzip(file)).resolves.toMatchObject({ ok: false });
  });
});
