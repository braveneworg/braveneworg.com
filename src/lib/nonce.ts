/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { headers } from 'next/headers';

import { NONCE_HEADER } from '@/lib/security-headers';

/** This request's CSP nonce, for scripts the app renders itself. */
export const getNonce = async (): Promise<string | undefined> => (await headers()).get(NONCE_HEADER) ?? undefined;
