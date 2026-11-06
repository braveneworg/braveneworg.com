import 'server-only';

import { headers } from 'next/headers';

import { NONCE_HEADER } from '@/lib/security-headers';

/** This request's CSP nonce, for scripts the app renders itself. */
export const getNonce = async (): Promise<string | undefined> => (await headers()).get(NONCE_HEADER) ?? undefined;
