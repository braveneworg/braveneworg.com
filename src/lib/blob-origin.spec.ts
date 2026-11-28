/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { blobOrigin, blobStoreId, extraBlobOrigins } from './blob-origin';

// Low-entropy stand-ins in the token's shape: `vercel_blob_rw_<store>_<secret>`.
const TOKEN = 'vercel_blob_rw_store1_placeholder';

describe('blobStoreId', () => {
  it('is the store id inside the token', () => {
    expect(blobStoreId(TOKEN)).toBe('store1');
  });

  it('lowercases the store id, as the adapter does', () => {
    expect(blobStoreId('vercel_blob_rw_STORE1_placeholder')).toBe('store1');
  });

  it.each([
    ['no token', undefined],
    ['an empty token', ''],
    ['a read-only token', 'vercel_blob_ro_store1_placeholder'],
    ['a token with no secret part', 'vercel_blob_rw_store1'],
    ['a store id that is not alphanumeric', 'vercel_blob_rw_store-1_placeholder'],
  ])('is undefined for %s', (_label, token) => {
    expect(blobStoreId(token)).toBeUndefined();
  });
});

describe('blobOrigin', () => {
  it('is the public origin of the token’s store', () => {
    expect(blobOrigin(TOKEN)).toBe('https://store1.public.blob.vercel-storage.com');
  });

  it('lowercases the store id, as the adapter does', () => {
    expect(blobOrigin('vercel_blob_rw_STORE1_placeholder')).toBe('https://store1.public.blob.vercel-storage.com');
  });

  it('never carries the secret part of the token', () => {
    expect(blobOrigin(TOKEN)).not.toContain('placeholder');
  });

  it.each([
    ['no token', undefined],
    ['an empty token', ''],
    ['a read-only token', 'vercel_blob_ro_store1_placeholder'],
    ['a token with no secret part', 'vercel_blob_rw_store1'],
    ['a store id that is not alphanumeric', 'vercel_blob_rw_store-1_placeholder'],
  ])('is undefined for %s', (_label, token) => {
    expect(blobOrigin(token)).toBeUndefined();
  });
});

describe('extraBlobOrigins', () => {
  it('is the public origin of each listed store', () => {
    expect(extraBlobOrigins('store2,store3')).toEqual([
      'https://store2.public.blob.vercel-storage.com',
      'https://store3.public.blob.vercel-storage.com',
    ]);
  });

  it('trims spaces and lowercases the ids', () => {
    expect(extraBlobOrigins(' STORE2 , store3 ')).toEqual([
      'https://store2.public.blob.vercel-storage.com',
      'https://store3.public.blob.vercel-storage.com',
    ]);
  });

  it.each([
    ['no value', undefined],
    ['an empty value', ''],
    ['only separators', ' , ,'],
  ])('is empty for %s', (_label, value) => {
    expect(extraBlobOrigins(value)).toEqual([]);
  });

  // An id is one DNS label. Anything else could name another host.
  it.each([
    ['a wildcard', '*'],
    ['a dotted host', 'evil.example'],
    ['a URL', 'https://store2.public.blob.vercel-storage.com'],
    ['a hyphenated id', 'store-2'],
    ['a token', 'vercel_blob_rw_store2_placeholder'],
  ])('drops %s and keeps the valid ids beside it', (_label, value) => {
    expect(extraBlobOrigins(`${value},store3`)).toEqual(['https://store3.public.blob.vercel-storage.com']);
  });
});
