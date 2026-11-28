/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { blobStoreId } from '@/lib/blob-origin';

import {
  mergeEnv,
  parseBackupArgs,
  productionBlobStore as productionBlobStoreWith,
  type ProductionBlobStoreResult,
  resolveBackupDir,
  type ScriptEnv,
  timestampSlug,
} from './cli';

/** The check as the entry scripts wire it, with the real token parser. */
const productionBlobStore = (env: ScriptEnv): ProductionBlobStoreResult => productionBlobStoreWith(env, blobStoreId);

// Low-entropy stand-ins in the token's shape: `vercel_blob_rw_<store>_<secret>`.
const PROD_TOKEN = 'vercel_blob_rw_store1_placeholder';

describe('parseBackupArgs', () => {
  it('defaults the env file to .env and takes no positional', () => {
    expect(parseBackupArgs([], { positional: 'none', flags: [] })).toEqual({
      ok: true,
      args: { envFile: '.env', positional: undefined, flags: {} },
    });
  });

  it('reads --env and the boolean flags the caller declares', () => {
    const result = parseBackupArgs(['--env', '.env.production.local', '--allow-remote', 'dump.archive.gz'], {
      positional: 'required',
      flags: ['allow-remote'],
    });

    expect(result).toEqual({
      ok: true,
      args: {
        envFile: '.env.production.local',
        positional: 'dump.archive.gz',
        flags: { 'allow-remote': true },
      },
    });
  });

  it('reports an undeclared flag instead of ignoring it', () => {
    expect(parseBackupArgs(['--overwrite'], { positional: 'none', flags: [] })).toMatchObject({
      ok: false,
      error: expect.stringContaining('--overwrite'),
    });
  });

  it('requires the positional when the caller says so', () => {
    expect(parseBackupArgs([], { positional: 'required', flags: [] })).toEqual({
      ok: false,
      error: 'Expected the path of an archive as the one positional argument.',
    });
  });

  it('refuses a positional the caller did not ask for', () => {
    expect(parseBackupArgs(['stray'], { positional: 'none', flags: [] })).toMatchObject({ ok: false });
  });
});

describe('mergeEnv', () => {
  it('lets the env file override the process environment', () => {
    const merged = mergeEnv(
      { VERCEL_ENV: 'development', HOME: '/Users/me' },
      'VERCEL_ENV="production"\nDATABASE_URL=mongodb://x/db\n'
    );

    expect(merged).toEqual({ VERCEL_ENV: 'production', HOME: '/Users/me', DATABASE_URL: 'mongodb://x/db' });
  });

  it('does not mutate the environment it was given', () => {
    const base = { A: '1' };

    mergeEnv(base, 'A=2');

    expect(base).toEqual({ A: '1' });
  });
});

describe('resolveBackupDir', () => {
  it('defaults to the backups folder beside the project', () => {
    expect(resolveBackupDir({}, '/Users/me')).toBe('/Users/me/projects/braveneworg/backups');
  });

  it('honours BACKUP_DIR and expands a leading tilde', () => {
    expect(resolveBackupDir({ BACKUP_DIR: '/Volumes/ext/bno' }, '/Users/me')).toBe('/Volumes/ext/bno');
    expect(resolveBackupDir({ BACKUP_DIR: '~/bno-backups' }, '/Users/me')).toBe('/Users/me/bno-backups');
  });

  it('treats an empty BACKUP_DIR as unset', () => {
    expect(resolveBackupDir({ BACKUP_DIR: '' }, '/Users/me')).toBe('/Users/me/projects/braveneworg/backups');
  });
});

describe('timestampSlug', () => {
  it('renders a UTC instant that is safe in a filename', () => {
    expect(timestampSlug(new Date('2026-11-08T14:05:33.123Z'))).toBe('2026-11-08T14-05-33Z');
  });
});

describe('productionBlobStore', () => {
  it('hands back the production token when it belongs to the named store', () => {
    expect(productionBlobStore({ BLOB_PROD_READ_WRITE_TOKEN: PROD_TOKEN, BLOB_PROD_STORE_ID: 'store1' })).toEqual({
      ok: true,
      token: PROD_TOKEN,
    });
  });

  it.each([
    ['in another case', 'STORE1'],
    ['with the dashboard’s store_ prefix', 'store_store1'],
    ['with spaces around it', ' store1 '],
  ])('accepts the store id %s', (_label, storeId) => {
    expect(productionBlobStore({ BLOB_PROD_READ_WRITE_TOKEN: PROD_TOKEN, BLOB_PROD_STORE_ID: storeId })).toEqual({
      ok: true,
      token: PROD_TOKEN,
    });
  });

  it('ignores VERCEL_ENV and the other environments’ tokens', () => {
    expect(
      productionBlobStore({
        VERCEL_ENV: 'development',
        DEV_BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_store2_placeholder',
        PREVIEW_BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_store3_placeholder',
        BLOB_PROD_READ_WRITE_TOKEN: PROD_TOKEN,
        BLOB_PROD_STORE_ID: 'store1',
      })
    ).toEqual({ ok: true, token: PROD_TOKEN });
  });

  it.each([
    ['unset', {}],
    ['empty', { BLOB_PROD_READ_WRITE_TOKEN: '' }],
  ])('refuses when the token is %s, whatever other token is there', (_label, token) => {
    expect(
      productionBlobStore({
        ...token,
        BLOB_PROD_STORE_ID: 'store1',
        DEV_BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_store2_placeholder',
        BLOB_READ_WRITE_TOKEN: PROD_TOKEN,
      })
    ).toEqual({ ok: false, error: expect.stringContaining('BLOB_PROD_READ_WRITE_TOKEN is not set') });
  });

  it.each([
    ['unset', {}],
    ['empty', { BLOB_PROD_STORE_ID: '' }],
    ['only spaces', { BLOB_PROD_STORE_ID: '  ' }],
  ])('refuses when the store id is %s', (_label, storeId) => {
    expect(productionBlobStore({ BLOB_PROD_READ_WRITE_TOKEN: PROD_TOKEN, ...storeId })).toEqual({
      ok: false,
      error: expect.stringContaining('BLOB_PROD_STORE_ID is not set'),
    });
  });

  it('refuses a value that is not a read-write token', () => {
    expect(
      productionBlobStore({
        BLOB_PROD_READ_WRITE_TOKEN: 'vercel_blob_ro_store1_placeholder',
        BLOB_PROD_STORE_ID: 'store1',
      })
    ).toEqual({ ok: false, error: expect.stringContaining('not a Vercel Blob read-write token') });
  });

  it('refuses a token that belongs to another store', () => {
    expect(productionBlobStore({ BLOB_PROD_READ_WRITE_TOKEN: PROD_TOKEN, BLOB_PROD_STORE_ID: 'store2' })).toEqual({
      ok: false,
      error: expect.stringContaining('different store'),
    });
  });

  it.each([
    ['a malformed token', { BLOB_PROD_READ_WRITE_TOKEN: 'not-a-token-shape', BLOB_PROD_STORE_ID: 'store1' }, 'shape'],
    ['a mismatch', { BLOB_PROD_READ_WRITE_TOKEN: PROD_TOKEN, BLOB_PROD_STORE_ID: 'store2' }, 'placeholder'],
    ['a mismatch', { BLOB_PROD_READ_WRITE_TOKEN: PROD_TOKEN, BLOB_PROD_STORE_ID: 'store2' }, 'store2'],
  ])('never quotes a value in the error for %s', (_label, env, secret) => {
    expect(productionBlobStore(env)).toEqual({ ok: false, error: expect.not.stringContaining(secret) });
  });
});
