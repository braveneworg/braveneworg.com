/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import config from '@payload-config';
import { getPayload, type Payload } from 'payload';

/** `draft: true` reads the latest draft, uncached; only set it in draft mode. */
export interface ReadOptions {
  draft?: boolean;
}

/** The Local API. `getPayload` reuses one instance per server process. */
export const getPayloadClient = (): Promise<Payload> => getPayload({ config });
