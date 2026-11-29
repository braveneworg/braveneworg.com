/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Media backups: every file in one Blob store under the `media` prefix,
 * downloaded by its public URL into a `.tar.gz` with a manifest, and the
 * reverse. The Blob client and `fetch` are injected so the specs can run the
 * whole round trip against a fake store and the real `tar`.
 */
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { z } from 'zod';

import { timestampSlug } from './cli';
import { runTool } from './mongo-tools';

/** The one prefix `src/payload.config.ts` gives the media collection on Blob. */
export const MEDIA_PREFIX = 'media';

/** Matches `cacheControlMaxAge` in `src/payload.config.ts`, so restored files cache like uploads. */
const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

const DOWNLOAD_CONCURRENCY = 4;
const DOWNLOAD_TIMEOUT_MS = 60_000;
const MANIFEST_FILE = 'manifest.json';

/** The fields of a listed blob this tool uses. */
export interface MediaBlob {
  url: string;
  downloadUrl: string;
  pathname: string;
  size: number;
  uploadedAt: Date;
}

export interface BlobListPage {
  blobs: MediaBlob[];
  cursor?: string;
  hasMore: boolean;
}

export interface BlobPutOptions {
  access: 'public';
  addRandomSuffix: false;
  allowOverwrite: boolean;
  cacheControlMaxAge: number;
  contentType?: string;
  token: string;
}

/** The slice of `@vercel/blob` these scripts call. */
export interface BlobClient {
  list(options: { prefix: string; cursor?: string; token: string }): Promise<BlobListPage>;
  put(pathname: string, body: Buffer, options: BlobPutOptions): Promise<{ pathname: string }>;
}

const manifestFileSchema = z.object({
  pathname: z.string().min(1),
  url: z.string(),
  size: z.number().int().nonnegative(),
  uploadedAt: z.string(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  contentType: z.string().nullable(),
});

const manifestFailureSchema = z.object({
  pathname: z.string(),
  url: z.string(),
  error: z.string(),
});

const manifestSchema = z.object({
  version: z.literal(1),
  createdAt: z.string(),
  environment: z.string(),
  prefix: z.string(),
  complete: z.boolean(),
  files: z.array(manifestFileSchema),
  failures: z.array(manifestFailureSchema),
});

export type ManifestFile = z.infer<typeof manifestFileSchema>;
export type ManifestFailure = z.infer<typeof manifestFailureSchema>;
export type MediaManifest = z.infer<typeof manifestSchema>;

/** Every blob under the media prefix, following the cursor to the last page. */
export const listMediaBlobs = async (client: BlobClient, token: string): Promise<MediaBlob[]> => {
  const blobs: MediaBlob[] = [];
  let cursor: string | undefined;

  do {
    const page: BlobListPage = await client.list({ prefix: MEDIA_PREFIX, cursor, token });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor !== undefined);

  return blobs;
};

interface DownloadMediaOptions {
  blobs: readonly MediaBlob[];
  /** The directory the archive is built in; files land at their pathnames under it. */
  dir: string;
  fetch: typeof fetch;
}

export interface DownloadMediaResult {
  files: ManifestFile[];
  failures: ManifestFailure[];
}

/** The absolute path a pathname maps to inside `dir`, or undefined when it would escape. */
const safeArchivePath = (dir: string, pathname: string): string | undefined => {
  const root = path.resolve(dir);
  const target = path.resolve(root, pathname);

  return target.startsWith(`${root}${path.sep}`) ? target : undefined;
};

const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const downloadOne = async (
  { dir, fetch: fetchImpl }: Omit<DownloadMediaOptions, 'blobs'>,
  blob: MediaBlob
): Promise<ManifestFile> => {
  const target = safeArchivePath(dir, blob.pathname);

  if (target === undefined) {
    throw new Error('pathname escapes the archive');
  }

  const response = await fetchImpl(blob.url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const body = Buffer.from(await response.arrayBuffer());
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, body);

  return {
    pathname: blob.pathname,
    url: blob.url,
    size: body.length,
    uploadedAt: blob.uploadedAt.toISOString(),
    sha256: createHash('sha256').update(body).digest('hex'),
    contentType: response.headers.get('content-type'),
  };
};

/** Download every blob, a few at a time, recording each failure instead of stopping. */
export const downloadMedia = async ({
  blobs,
  dir,
  fetch: fetchImpl,
}: DownloadMediaOptions): Promise<DownloadMediaResult> => {
  const files: ManifestFile[] = [];
  const failures: ManifestFailure[] = [];
  const queue = [...blobs];

  const worker = async (): Promise<void> => {
    for (let blob = queue.shift(); blob !== undefined; blob = queue.shift()) {
      try {
        files.push(await downloadOne({ dir, fetch: fetchImpl }, blob));
      } catch (error) {
        failures.push({ pathname: blob.pathname, url: blob.url, error: errorMessage(error) });
      }
    }
  };

  await Promise.all(Array.from({ length: DOWNLOAD_CONCURRENCY }, worker));

  return { files, failures };
};

interface MediaArchiveNameOptions {
  environment: string;
  date: Date;
  complete: boolean;
}

/** `media-<environment>-<instant>[-incomplete].tar.gz`. */
export const mediaArchiveName = ({ environment, date, complete }: MediaArchiveNameOptions): string =>
  `media-${environment}-${timestampSlug(date)}${complete ? '' : '-incomplete'}.tar.gz`;

const TAR_ENV = { ...process.env, COPYFILE_DISABLE: '1' };

const runTar = async (args: readonly string[]): Promise<void> => {
  const result = await runTool('tar', args, TAR_ENV);

  if (result.kind === 'missing') {
    throw new Error(result.message);
  }
  if (result.status !== 0) {
    throw new Error(`tar exited with status ${result.status}`);
  }
};

/** Pack the contents of `dir` into `archivePath`, paths relative to `dir`. */
export const createTarball = async ({ dir, archivePath }: { dir: string; archivePath: string }): Promise<void> => {
  await mkdir(path.dirname(archivePath), { recursive: true });
  await runTar(['-czf', archivePath, '-C', dir, '.']);
};

/** Unpack `archivePath` into `dir`, creating it. */
export const extractTarball = async ({ archivePath, dir }: { archivePath: string; dir: string }): Promise<void> => {
  await mkdir(dir, { recursive: true });
  await runTar(['-xzf', archivePath, '-C', dir]);
};

export type ReadManifestResult = { ok: true; manifest: MediaManifest } | { ok: false; error: string };

/** Read and validate `manifest.json` from an extracted archive. */
export const readManifest = async (dir: string): Promise<ReadManifestResult> => {
  const manifestPath = path.join(dir, MANIFEST_FILE);
  let raw: string;

  try {
    raw = await readFile(manifestPath, 'utf-8');
  } catch (error) {
    return { ok: false, error: `Could not read ${MANIFEST_FILE}: ${errorMessage(error)}` };
  }

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (error) {
    return { ok: false, error: `${MANIFEST_FILE} is not JSON: ${errorMessage(error)}` };
  }

  const parsed = manifestSchema.safeParse(json);

  return parsed.success
    ? { ok: true, manifest: parsed.data }
    : { ok: false, error: `${MANIFEST_FILE} is not a media backup manifest this tool wrote: ${parsed.error.message}` };
};

interface PlanRestoreOptions {
  files: readonly ManifestFile[];
  /** Pathnames already in the target store. */
  existing: ReadonlySet<string>;
  overwrite: boolean;
}

export interface RestorePlan {
  upload: ManifestFile[];
  skipped: ManifestFile[];
}

/** Which files to upload: all of them when overwriting, else only those the store lacks. */
export const planRestore = ({ files, existing, overwrite }: PlanRestoreOptions): RestorePlan => {
  const skipped = overwrite ? [] : files.filter(({ pathname }) => existing.has(pathname));
  const upload = files.filter((file) => !skipped.includes(file));

  return { upload, skipped };
};

interface RestoreGuardOptions {
  overwrite: boolean;
  allowProduction: boolean;
}

/**
 * Every restore goes into the production store. Overwriting what the live
 * site serves is the one action that needs an extra flag.
 */
export const restoreGuard = ({
  overwrite,
  allowProduction,
}: RestoreGuardOptions): 'proceed' | 'needs-allow-production' =>
  overwrite && !allowProduction ? 'needs-allow-production' : 'proceed';

interface BackupMediaOptions {
  client: BlobClient;
  token: string;
  fetch: typeof fetch;
  environment: string;
  backupDir: string;
  now: Date;
}

export interface BackupMediaResult {
  archivePath: string;
  manifest: MediaManifest;
}

/** List the store, download everything into a staging directory, write the manifest, pack it. */
export const backupMedia = async ({
  client,
  token,
  fetch: fetchImpl,
  environment,
  backupDir,
  now,
}: BackupMediaOptions): Promise<BackupMediaResult> => {
  const staging = await mkdtemp(path.join(tmpdir(), 'bno-media-backup-'));

  try {
    const blobs = await listMediaBlobs(client, token);
    const { files, failures } = await downloadMedia({ blobs, dir: staging, fetch: fetchImpl });
    const complete = failures.length === 0;
    const manifest: MediaManifest = {
      version: 1,
      createdAt: now.toISOString(),
      environment,
      prefix: MEDIA_PREFIX,
      complete,
      files,
      failures,
    };

    await writeFile(path.join(staging, MANIFEST_FILE), `${JSON.stringify(manifest, null, 2)}\n`);
    const archivePath = path.join(backupDir, 'media', mediaArchiveName({ environment, date: now, complete }));
    await createTarball({ dir: staging, archivePath });

    return { archivePath, manifest };
  } finally {
    await rm(staging, { force: true, recursive: true });
  }
};

interface RestoreMediaOptions {
  client: BlobClient;
  token: string;
  archivePath: string;
  overwrite: boolean;
}

export type RestoreMediaResult = { ok: true; uploaded: number; skipped: number } | { ok: false; error: string };

/** Verify every file against the manifest first, so a damaged archive uploads nothing. */
const verifyArchiveFiles = async (dir: string, files: readonly ManifestFile[]): Promise<string[]> => {
  const mismatches: string[] = [];

  for (const file of files) {
    const target = safeArchivePath(dir, file.pathname);

    if (target === undefined) {
      mismatches.push(`${file.pathname} (escapes the archive)`);
      continue;
    }

    try {
      const digest = createHash('sha256')
        .update(await readFile(target))
        .digest('hex');
      if (digest !== file.sha256) {
        mismatches.push(`${file.pathname} (hash mismatch)`);
      }
    } catch (error) {
      mismatches.push(`${file.pathname} (${errorMessage(error)})`);
    }
  }

  return mismatches;
};

/** Unpack the archive, check it, then upload what the store lacks (or everything, when overwriting). */
export const restoreMedia = async ({
  client,
  token,
  archivePath,
  overwrite,
}: RestoreMediaOptions): Promise<RestoreMediaResult> => {
  const staging = await mkdtemp(path.join(tmpdir(), 'bno-media-restore-'));

  try {
    await extractTarball({ archivePath, dir: staging });
    const read = await readManifest(staging);

    if (!read.ok) {
      return read;
    }

    const mismatches = await verifyArchiveFiles(staging, read.manifest.files);
    if (mismatches.length > 0) {
      return { ok: false, error: `The archive does not match its manifest: ${mismatches.join(', ')}` };
    }

    const existing = new Set((await listMediaBlobs(client, token)).map(({ pathname }) => pathname));
    const { upload, skipped } = planRestore({ files: read.manifest.files, existing, overwrite });

    for (const file of upload) {
      const target = safeArchivePath(staging, file.pathname);
      if (target === undefined) {
        continue;
      }

      await client.put(file.pathname, await readFile(target), {
        access: 'public',
        addRandomSuffix: false,
        allowOverwrite: overwrite,
        cacheControlMaxAge: ONE_YEAR_IN_SECONDS,
        contentType: file.contentType ?? undefined,
        token,
      });
    }

    return { ok: true, uploaded: upload.length, skipped: skipped.length };
  } finally {
    await rm(staging, { force: true, recursive: true });
  }
};
