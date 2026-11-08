/**
 * The real `@vercel/blob` behind the `BlobClient` interface the media scripts
 * use. Kept apart from the entry scripts so the specs never import the SDK.
 */
import { list, put } from '@vercel/blob';

import type { BlobClient } from './media-archive';

export const vercelBlobClient: BlobClient = {
  list: (options) => list(options),
  put: (pathname, body, options) => put(pathname, body, options),
};
