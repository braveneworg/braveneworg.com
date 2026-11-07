import 'server-only';

import config from '@payload-config';
import { getPayload, type Payload } from 'payload';

/** `draft: true` reads the latest draft, uncached; only set it in draft mode. */
export interface ReadOptions {
  draft?: boolean;
}

/** The Local API. `getPayload` reuses one instance per server process. */
export const getPayloadClient = (): Promise<Payload> => getPayload({ config });
