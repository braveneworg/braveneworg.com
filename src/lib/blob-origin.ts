/**
 * `vercel_blob_rw_<store id>_<secret>`: the same pattern the Vercel Blob
 * storage adapter parses the store id with.
 */
const BLOB_TOKEN = /^vercel_blob_rw_([a-z\d]+)_[a-z\d]+$/i;

/**
 * The public origin of the Vercel Blob store behind a read-write token,
 * `https://<store id>.public.blob.vercel-storage.com`, or `undefined` without a
 * valid token. Only the store id leaves this function, never the secret.
 */
export const blobOrigin = (token: string | undefined): string | undefined => {
  const storeId = token?.match(BLOB_TOKEN)?.[1];

  return storeId ? `https://${storeId.toLowerCase()}.public.blob.vercel-storage.com` : undefined;
};
