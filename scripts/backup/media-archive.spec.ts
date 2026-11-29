/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  backupMedia,
  type BlobClient,
  createTarball,
  downloadMedia,
  extractTarball,
  listMediaBlobs,
  mediaArchiveName,
  type MediaBlob,
  type MediaManifest,
  planRestore,
  readManifest,
  restoreGuard,
  restoreMedia,
} from './media-archive';

const sha256 = (body: string): string => createHash('sha256').update(body).digest('hex');

const blob = (pathname: string, size = 3): MediaBlob => ({
  pathname,
  url: `https://store.public.blob.vercel-storage.com/${pathname}`,
  downloadUrl: `https://store.public.blob.vercel-storage.com/${pathname}?download=1`,
  size,
  uploadedAt: new Date('2026-11-01T10:00:00.000Z'),
});

/** A store whose contents are a map of pathname to body, listing one blob per page. */
const fakeClient = (
  contents: Record<string, string>
): BlobClient & { puts: Array<{ pathname: string; body: string; allowOverwrite: boolean }> } => {
  const puts: Array<{ pathname: string; body: string; allowOverwrite: boolean }> = [];
  const store = new Map(Object.entries(contents));
  const pathnames = [...store.keys()];

  return {
    puts,
    list: async ({ cursor }) => {
      const index = cursor ? Number(cursor) : 0;
      const current = pathnames.at(index);
      const blobs = current ? [blob(current, store.get(current)?.length)] : [];
      const hasMore = index + 1 < pathnames.length;

      return { blobs, hasMore, cursor: hasMore ? String(index + 1) : undefined };
    },
    put: async (pathname, body, { allowOverwrite }) => {
      puts.push({ pathname, body: body.toString('utf-8'), allowOverwrite });

      return { pathname };
    },
  };
};

/** Serves the store's bodies by URL; a pathname listed in `broken` gets a 404. */
const fakeFetch =
  (contents: Record<string, string>, broken: string[] = []): typeof fetch =>
  async (input) => {
    const url = new URL(String(input));
    const pathname = url.pathname.slice(1);
    const body = new Map(Object.entries(contents)).get(pathname);

    if (body === undefined || broken.includes(pathname)) {
      return new Response('missing', { status: 404 });
    }

    return new Response(body, { status: 200, headers: { 'content-type': 'image/png' } });
  };

const STORE = {
  'media/hero/hero.png': 'HERO',
  'media/hero/hero-400x300.png': 'HERO-THUMB',
  'media/team/team.jpg': 'TEAM',
};

describe('listMediaBlobs', () => {
  it('follows the cursor until every page under the media prefix is read', async () => {
    const client = fakeClient(STORE);
    const listed = await listMediaBlobs(client, 'tok');

    expect(listed.map(({ pathname }) => pathname)).toEqual(Object.keys(STORE));
  });

  it('asks for the media prefix with the token on every page', async () => {
    const calls: Array<{ prefix: string; token: string }> = [];
    const client: BlobClient = {
      list: async ({ prefix, token }) => {
        calls.push({ prefix, token });

        return { blobs: [], hasMore: false };
      },
      put: async () => {
        throw new Error('not used');
      },
    };

    await listMediaBlobs(client, 'tok');

    expect(calls).toEqual([{ prefix: 'media', token: 'tok' }]);
  });
});

describe('downloadMedia', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'media-download-'));
  });

  afterEach(() => {
    rmSync(dir, { force: true, recursive: true });
  });

  it('writes each file at its store pathname and records its hash', async () => {
    const result = await downloadMedia({
      blobs: Object.keys(STORE).map((pathname) => blob(pathname)),
      dir,
      fetch: fakeFetch(STORE),
    });

    expect(readFileSync(path.join(dir, 'media/hero/hero.png'), 'utf-8')).toBe('HERO');
    expect(result.failures).toEqual([]);
    expect(result.files).toContainEqual({
      pathname: 'media/team/team.jpg',
      url: 'https://store.public.blob.vercel-storage.com/media/team/team.jpg',
      size: 4,
      uploadedAt: '2026-11-01T10:00:00.000Z',
      sha256: sha256('TEAM'),
      contentType: 'image/png',
    });
  });

  it('keeps going past a failed download and records the failure', async () => {
    const result = await downloadMedia({
      blobs: Object.keys(STORE).map((pathname) => blob(pathname)),
      dir,
      fetch: fakeFetch(STORE, ['media/hero/hero-400x300.png']),
    });

    expect(result.files.map(({ pathname }) => pathname).sort()).toEqual(['media/hero/hero.png', 'media/team/team.jpg']);
    expect(result.failures).toEqual([
      {
        pathname: 'media/hero/hero-400x300.png',
        url: 'https://store.public.blob.vercel-storage.com/media/hero/hero-400x300.png',
        error: 'HTTP 404',
      },
    ]);
  });

  it('records a thrown network error by its message', async () => {
    const result = await downloadMedia({
      blobs: [blob('media/a.png')],
      dir,
      fetch: async () => {
        throw new TypeError('fetch failed');
      },
    });

    expect(result.failures).toEqual([{ pathname: 'media/a.png', url: blob('media/a.png').url, error: 'fetch failed' }]);
  });

  it('refuses a pathname that would escape the archive directory', async () => {
    const result = await downloadMedia({ blobs: [blob('media/../../etc/passwd')], dir, fetch: fakeFetch({}) });

    expect(result.failures).toEqual([
      expect.objectContaining({ pathname: 'media/../../etc/passwd', error: 'pathname escapes the archive' }),
    ]);
    expect(existsSync(path.join(dir, '..', 'etc'))).toBe(false);
  });
});

describe('mediaArchiveName', () => {
  const date = new Date('2026-11-08T14:05:33Z');

  it('names a complete archive by store environment and instant', () => {
    expect(mediaArchiveName({ environment: 'production', date, complete: true })).toBe(
      'media-production-2026-11-08T14-05-33Z.tar.gz'
    );
  });

  it('marks an incomplete archive in the name', () => {
    expect(mediaArchiveName({ environment: 'development', date, complete: false })).toBe(
      'media-development-2026-11-08T14-05-33Z-incomplete.tar.gz'
    );
  });
});

describe('tarballs', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'media-tar-'));
  });

  afterEach(() => {
    rmSync(dir, { force: true, recursive: true });
  });

  it('round-trips a directory through a .tar.gz', async () => {
    const source = path.join(dir, 'src');
    mkdirSync(path.join(source, 'media/x'), { recursive: true });
    writeFileSync(path.join(source, 'media/x/a.png'), 'A');
    writeFileSync(path.join(source, 'manifest.json'), '{}');
    const archivePath = path.join(dir, 'out.tar.gz');
    const target = path.join(dir, 'restored');

    await createTarball({ dir: source, archivePath });
    await extractTarball({ archivePath, dir: target });

    expect(readFileSync(path.join(target, 'media/x/a.png'), 'utf-8')).toBe('A');
    expect(readFileSync(path.join(target, 'manifest.json'), 'utf-8')).toBe('{}');
  });
});

describe('readManifest', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'media-manifest-'));
  });

  afterEach(() => {
    rmSync(dir, { force: true, recursive: true });
  });

  it('rejects a manifest that is not the shape this tool writes', async () => {
    writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({ version: 2, files: 'nope' }));

    await expect(readManifest(dir)).resolves.toMatchObject({ ok: false });
  });

  it('rejects a manifest that is not JSON', async () => {
    writeFileSync(path.join(dir, 'manifest.json'), '{not json');

    await expect(readManifest(dir)).resolves.toMatchObject({ ok: false, error: expect.stringContaining('not JSON') });
  });

  it('rejects a missing manifest with a message naming the file', async () => {
    await expect(readManifest(dir)).resolves.toEqual({ ok: false, error: expect.stringContaining('manifest.json') });
  });
});

describe('planRestore', () => {
  const files: MediaManifest['files'] = [
    { pathname: 'media/a.png', url: 'u', size: 1, uploadedAt: 't', sha256: 'h', contentType: 'image/png' },
    { pathname: 'media/b.png', url: 'u', size: 1, uploadedAt: 't', sha256: 'h', contentType: 'image/png' },
  ];

  it('skips files already in the store unless overwriting', () => {
    expect(planRestore({ files, existing: new Set(['media/a.png']), overwrite: false })).toEqual({
      upload: [files[1]],
      skipped: [files[0]],
    });
  });

  it('uploads everything when overwriting', () => {
    expect(planRestore({ files, existing: new Set(['media/a.png']), overwrite: true })).toEqual({
      upload: files,
      skipped: [],
    });
  });
});

describe('restoreGuard', () => {
  it('lets a restore that only adds missing files proceed', () => {
    expect(restoreGuard({ overwrite: false, allowProduction: false })).toBe('proceed');
  });

  it('requires --allow-production to overwrite', () => {
    expect(restoreGuard({ overwrite: true, allowProduction: false })).toBe('needs-allow-production');
  });

  it('lets an overwrite proceed with --allow-production', () => {
    expect(restoreGuard({ overwrite: true, allowProduction: true })).toBe('proceed');
  });
});

describe('backupMedia and restoreMedia', () => {
  let backupDir: string;

  beforeEach(() => {
    backupDir = mkdtempSync(path.join(tmpdir(), 'media-backup-'));
  });

  afterEach(() => {
    rmSync(backupDir, { force: true, recursive: true });
  });

  it('writes a complete archive with a manifest under BACKUP_DIR/media', async () => {
    const result = await backupMedia({
      client: fakeClient(STORE),
      token: 'tok',
      fetch: fakeFetch(STORE),
      environment: 'development',
      backupDir,
      now: new Date('2026-11-08T14:05:33Z'),
    });

    expect(result).toMatchObject({
      archivePath: path.join(backupDir, 'media', 'media-development-2026-11-08T14-05-33Z.tar.gz'),
      manifest: { version: 1, environment: 'development', prefix: 'media', complete: true, failures: [] },
    });
    expect(result.manifest.files).toHaveLength(3);
    expect(existsSync(result.archivePath)).toBe(true);
  });

  it('marks the archive and manifest incomplete when a download fails', async () => {
    const result = await backupMedia({
      client: fakeClient(STORE),
      token: 'tok',
      fetch: fakeFetch(STORE, ['media/team/team.jpg']),
      environment: 'development',
      backupDir,
      now: new Date('2026-11-08T14:05:33Z'),
    });

    expect(path.basename(result.archivePath)).toBe('media-development-2026-11-08T14-05-33Z-incomplete.tar.gz');
    expect(result.manifest.complete).toBe(false);
    expect(result.manifest.failures).toHaveLength(1);
  });

  it('restores the missing files and skips the ones the store already has', async () => {
    const { archivePath } = await backupMedia({
      client: fakeClient(STORE),
      token: 'tok',
      fetch: fakeFetch(STORE),
      environment: 'development',
      backupDir,
      now: new Date(),
    });
    const target = fakeClient({ 'media/hero/hero.png': 'HERO' });

    const result = await restoreMedia({ client: target, token: 'tok', archivePath, overwrite: false });

    expect(result).toEqual({ ok: true, uploaded: 2, skipped: 1 });
    expect(
      target.puts.map(({ pathname, body, allowOverwrite }) => `${pathname}:${body}:${allowOverwrite}`).sort()
    ).toEqual(['media/hero/hero-400x300.png:HERO-THUMB:false', 'media/team/team.jpg:TEAM:false']);
  });

  it('uploads everything with overwrite allowed when asked to overwrite', async () => {
    const { archivePath } = await backupMedia({
      client: fakeClient(STORE),
      token: 'tok',
      fetch: fakeFetch(STORE),
      environment: 'development',
      backupDir,
      now: new Date(),
    });
    const target = fakeClient(STORE);

    const result = await restoreMedia({ client: target, token: 'tok', archivePath, overwrite: true });

    expect(result).toEqual({ ok: true, uploaded: 3, skipped: 0 });
    expect(target.puts.every(({ allowOverwrite }) => allowOverwrite)).toBe(true);
  });

  it('refuses an archive whose files do not match their manifest hashes', async () => {
    const { archivePath } = await backupMedia({
      client: fakeClient(STORE),
      token: 'tok',
      fetch: fakeFetch(STORE),
      environment: 'development',
      backupDir,
      now: new Date(),
    });
    const tampered = path.join(backupDir, 'tampered');
    await extractTarball({ archivePath, dir: tampered });
    writeFileSync(path.join(tampered, 'media/team/team.jpg'), 'NOT TEAM');
    const tamperedArchive = path.join(backupDir, 'tampered.tar.gz');
    await createTarball({ dir: tampered, archivePath: tamperedArchive });
    const target = fakeClient({});

    const result = await restoreMedia({ client: target, token: 'tok', archivePath: tamperedArchive, overwrite: false });

    expect(result).toEqual({ ok: false, error: expect.stringContaining('media/team/team.jpg') });
    expect(target.puts).toEqual([]);
  });
});
