/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Running `mongodump` and `mongorestore` without ever putting the connection
 * string on a command line, where `ps` could read it. The string goes in a
 * config file only its owner can read, which exists for the length of one
 * tool run.
 */
import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';

interface ToolPaths {
  /** The YAML config file carrying `uri:`. */
  configPath: string;
  /** The `.archive.gz` to write or read. */
  archivePath: string;
}

/** Arguments for `mongodump`: one gzipped archive of the database the uri names. */
export const dumpArgs = ({ configPath, archivePath }: ToolPaths): string[] => [
  `--config=${configPath}`,
  `--archive=${archivePath}`,
  '--gzip',
];

/**
 * Arguments for `mongorestore`: `--drop`, so each collection the archive
 * holds is dropped and written again as the archive has it, indexes
 * included. A collection the archive does not hold is left as it is: the
 * tool drops only what it is about to restore.
 */
export const restoreArgs = ({ configPath, archivePath }: ToolPaths): string[] => [
  ...dumpArgs({ configPath, archivePath }),
  '--drop',
];

/**
 * Run `callback` with the path of a config file holding the connection string,
 * then remove the file whatever happened. The tools read `uri:` from a YAML
 * file given as `--config`; `JSON.stringify` yields a valid YAML double-quoted
 * scalar for any string.
 */
export const withToolConfig = async <T>(url: string, callback: (configPath: string) => Promise<T>): Promise<T> => {
  const dir = await mkdtemp(path.join(tmpdir(), 'bno-mongo-'));
  const configPath = path.join(dir, 'tool.yaml');

  try {
    await writeFile(configPath, `uri: ${JSON.stringify(url)}\n`, { mode: 0o600 });

    return await callback(configPath);
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
};

export type RunToolResult = { kind: 'exited'; status: number } | { kind: 'missing'; message: string };

/** Run a tool with inherited stdio and report how it ended. Never throws for a missing binary. */
export const runTool = (
  bin: string,
  args: readonly string[],
  env: NodeJS.ProcessEnv = process.env
): Promise<RunToolResult> =>
  new Promise((resolve) => {
    const child = spawn(bin, args, { stdio: 'inherit', env });

    child.once('error', (error: NodeJS.ErrnoException) => {
      const reason = error.code === 'ENOENT' ? 'is not installed or not on PATH' : error.message;
      resolve({ kind: 'missing', message: `${bin} ${reason}` });
    });
    child.once('exit', (code, signal) => {
      resolve({ kind: 'exited', status: code ?? (signal ? 1 : 0) });
    });
  });

export type VerifyGzipResult = { ok: true; bytes: number } | { ok: false; error: string };

/** Decompress the whole file and count the bytes, so a truncated or empty archive is caught at backup time. */
export const verifyGzip = async (filePath: string): Promise<VerifyGzipResult> => {
  let bytes = 0;

  try {
    await pipeline(createReadStream(filePath), createGunzip(), async (chunks) => {
      for await (const chunk of chunks) {
        bytes += (chunk as Buffer).length;
      }
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }

  return bytes > 0 ? { ok: true, bytes } : { ok: false, error: 'the archive decompressed to nothing' };
};
