/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
