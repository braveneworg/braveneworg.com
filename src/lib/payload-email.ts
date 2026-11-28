/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { resendAdapter } from '@payloadcms/email-resend';
import type { EmailAdapter } from 'payload';

/**
 * An environment such as `process.env`. Not `NodeJS.ProcessEnv`, whose
 * required `NODE_ENV` a spec's literal would have to invent.
 */
interface PayloadEmailEnv {
  readonly [name: string]: string | undefined;
}

/**
 * Who Payload's own emails come from: the password reset, and anything sent
 * with `payload.sendEmail`. The address is on the domain Resend has verified.
 * The site's emails to and about leads have their own sender, `EMAIL_FROM`.
 */
export const ADMIN_EMAIL_FROM_ADDRESS = 'admin@braveneworg.com';
export const ADMIN_EMAIL_FROM_NAME = 'Brave New Org, LLC';

/**
 * Payload's email adapter: Resend, with the key the site's own emails use.
 * Without a key (a fresh clone, CI) there is none, and Payload logs each email
 * it would have sent instead of failing the request that asked for it.
 */
export const payloadEmail = ({ RESEND_API_KEY: apiKey }: PayloadEmailEnv): EmailAdapter | undefined =>
  apiKey
    ? resendAdapter({
        apiKey,
        defaultFromAddress: ADMIN_EMAIL_FROM_ADDRESS,
        defaultFromName: ADMIN_EMAIL_FROM_NAME,
      })
    : undefined;
