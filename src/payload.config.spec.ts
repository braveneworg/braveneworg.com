import type { VercelBlobStorageOptions } from '@payloadcms/storage-vercel-blob';
import type { Config } from 'payload';

const { vercelBlobStorage } = vi.hoisted(() => ({
  vercelBlobStorage: vi.fn(
    (_options: VercelBlobStorageOptions) =>
      (config: Config): Config =>
        config
  ),
}));

vi.mock('@payloadcms/storage-vercel-blob', () => ({ vercelBlobStorage }));

describe('payload config media storage', () => {
  let options: VercelBlobStorageOptions | undefined;

  // Mocks are reset before each test, so keep what the config passed.
  beforeAll(async () => {
    vi.stubEnv('VERCEL_ENV', 'development');
    vi.stubEnv('DEV_BLOB_READ_WRITE_TOKEN', 'vercel_blob_rw_store1_placeholder');
    await import('./payload.config');
    [[options]] = vercelBlobStorage.mock.calls;
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  // Public URLs on Blob's CDN, with no function in the path.
  it('serves media straight from the Blob store under media/', () => {
    expect({ collections: options?.collections, token: options?.token }).toEqual({
      collections: { media: { prefix: 'media', disablePayloadAccessControl: true } },
      token: 'vercel_blob_rw_store1_placeholder',
    });
  });

  // The browser sends the original to Blob, past Vercel's 4.5 MB body limit.
  it('uploads from the browser', () => {
    expect(options?.clientUploads).toBe(true);
  });

  // The adapter defaults sizes to a year but passes nothing for client
  // uploads, so the original would get Vercel Blob's one-month default.
  it('caches every upload, the original included, for a year', () => {
    expect(options?.cacheControlMaxAge).toBe(31_536_000);
  });

  it('keeps the media schema the same with or without a token', () => {
    expect(options?.alwaysInsertFields).toBe(true);
  });
});
