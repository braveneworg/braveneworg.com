/**
 * `vercel_blob_rw_<store id>_<secret>`: the same pattern the Vercel Blob
 * storage adapter parses the store id with.
 */
const BLOB_TOKEN = /^vercel_blob_rw_([a-z\d]+)_[a-z\d]+$/i;

/** A store id on its own: one DNS label, so it can never name another host. */
const STORE_ID = /^[a-z\d]+$/i;

const storeOrigin = (storeId: string): string => `https://${storeId.toLowerCase()}.public.blob.vercel-storage.com`;

/**
 * The public origin of the Vercel Blob store behind a read-write token,
 * `https://<store id>.public.blob.vercel-storage.com`, or `undefined` without a
 * valid token. Only the store id leaves this function, never the secret.
 */
export const blobOrigin = (token: string | undefined): string | undefined => {
  const storeId = token?.match(BLOB_TOKEN)?.[1];

  return storeId ? storeOrigin(storeId) : undefined;
};

/**
 * The public origins of the stores listed by id in `EXTRA_MEDIA_BLOB_STORES`
 * (comma-separated), for reading uploads this environment has no token for:
 * local work against a database whose media documents point at another
 * environment's store. A store id is public (it is the host of every image
 * URL), so no token is needed to show its images. Anything that is not a bare
 * id is dropped, so the list can never widen to a wildcard or another host.
 */
export const extraBlobOrigins = (storeIds: string | undefined): string[] =>
  (storeIds ?? '')
    .split(',')
    .map((storeId) => storeId.trim())
    .filter((storeId) => STORE_ID.test(storeId))
    .map(storeOrigin);
