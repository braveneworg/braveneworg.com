/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { z } from 'zod';

// Same reason as `audit-request.ts`: Zod 4 would probe `eval`, which the CSP refuses.
z.config({ jitless: true });

/**
 * The key to a request's pay page: 32 random bytes as hex, issued when the
 * request is stored and never the document id. Anyone with the token can
 * pay for that audit and see that it is paid, nothing more.
 */
export const PAY_TOKEN_BYTES = 32;
export const payTokenSchema = z.string().regex(/^[a-f0-9]{64}$/, 'Not a pay token.');

/** The one thing a Checkout Session carries back to us: which request it pays for. */
export const checkoutSessionMetadataSchema = z.object({ auditRequestId: z.string().min(1) });
