/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { z } from 'zod';

import { TURNSTILE_TOKEN_FIELD } from '@/lib/turnstile';

/** The challenge form carries one thing: the token Turnstile wrote into it. */
export const loginChallengeSchema = z.object({ [TURNSTILE_TOKEN_FIELD]: z.string().trim().min(1) });

export type LoginChallengeInput = z.infer<typeof loginChallengeSchema>;
