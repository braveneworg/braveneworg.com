import 'server-only';

import { headers } from 'next/headers';

/** The request header `src/proxy.ts` carries the CSP nonce in. */
export const NONCE_HEADER = 'x-nonce';

/** This request's CSP nonce, for scripts the app renders itself. */
export const getNonce = async (): Promise<string | undefined> => (await headers()).get(NONCE_HEADER) ?? undefined;
