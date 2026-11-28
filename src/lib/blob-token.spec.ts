/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { blobToken } from './blob-token';

// Low-entropy stand-ins in the token's shape: `vercel_blob_rw_<store>_<secret>`.
const DEV = 'vercel_blob_rw_devstore_placeholder';
const PREVIEW = 'vercel_blob_rw_previewstore_placeholder';
const PROD = 'vercel_blob_rw_prodstore_placeholder';

/**
 * All three tokens at once, which no deployment has: each store is connected
 * to its one environment. Setting them together proves only the right one is read.
 */
const ALL_TOKENS = {
  DEV_BLOB_READ_WRITE_TOKEN: DEV,
  PREVIEW_BLOB_READ_WRITE_TOKEN: PREVIEW,
  BLOB_PROD_READ_WRITE_TOKEN: PROD,
};

describe('blobToken', () => {
  it.each([
    ['production', PROD],
    ['preview', PREVIEW],
    ['development', DEV],
  ])('reads the %s store’s token', (environment, token) => {
    expect(blobToken({ ...ALL_TOKENS, VERCEL_ENV: environment })).toBe(token);
  });

  // `next dev`, `next build` on a laptop and CI set no VERCEL_ENV.
  it('reads the development token when VERCEL_ENV is unset', () => {
    expect(blobToken(ALL_TOKENS)).toBe(DEV);
  });

  it('reads the development token when VERCEL_ENV is empty', () => {
    expect(blobToken({ ...ALL_TOKENS, VERCEL_ENV: '' })).toBe(DEV);
  });

  it('is undefined for an environment it does not know, rather than guessing', () => {
    expect(blobToken({ ...ALL_TOKENS, VERCEL_ENV: 'staging' })).toBeUndefined();
  });

  it('is undefined when the environment’s token is empty', () => {
    expect(blobToken({ ...ALL_TOKENS, BLOB_PROD_READ_WRITE_TOKEN: '', VERCEL_ENV: 'production' })).toBeUndefined();
  });

  // Production must never write into the preview or development store.
  it.each([
    ['production', { DEV_BLOB_READ_WRITE_TOKEN: DEV, PREVIEW_BLOB_READ_WRITE_TOKEN: PREVIEW }],
    ['preview', { DEV_BLOB_READ_WRITE_TOKEN: DEV, BLOB_PROD_READ_WRITE_TOKEN: PROD }],
    ['development', { PREVIEW_BLOB_READ_WRITE_TOKEN: PREVIEW, BLOB_PROD_READ_WRITE_TOKEN: PROD }],
  ])('never reads another environment’s token in %s', (environment, tokens) => {
    expect(blobToken({ ...tokens, VERCEL_ENV: environment })).toBeUndefined();
  });

  it('ignores the unprefixed BLOB_READ_WRITE_TOKEN', () => {
    expect(blobToken({ BLOB_READ_WRITE_TOKEN: DEV, VERCEL_ENV: 'development' })).toBeUndefined();
  });
});
