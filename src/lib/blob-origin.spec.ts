import { blobOrigin } from './blob-origin';

// Low-entropy stand-ins in the token's shape: `vercel_blob_rw_<store>_<secret>`.
const TOKEN = 'vercel_blob_rw_store1_placeholder';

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
