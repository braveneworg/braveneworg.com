/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use server';

import { isAdminSession } from '@/lib/admin-session';
import { logger } from '@/lib/logger';
import { type InvoicingResult, InvoicingService } from '@/lib/services/InvoicingService';
import { invoicingActionSchema } from '@/lib/validation/invoicing';

const NOT_SIGNED_IN = 'Sign in to the admin to do this.';
const NOT_UNDERSTOOD = 'That request was not understood. Reload the page and try again.';
const FAILED = 'Something went wrong. Reload the page to see where the document stands before trying again.';

const refused = (message: string): InvoicingResult => ({ ok: false, message });

/**
 * The one way the admin's buttons reach `InvoicingService`. A Server Action
 * is a public endpoint that anyone can post to, and the collections' access
 * rules do not reach it, so it asks for itself whether the request is signed
 * in to the admin, before it reads what was posted. Then the whole input is
 * parsed and handed to the service whole, with the moment it is. The
 * service answers in words, which are passed on as they are.
 */
export const runInvoicingAction = async (input: unknown): Promise<InvoicingResult> => {
  try {
    if (!(await isAdminSession())) {
      return refused(NOT_SIGNED_IN);
    }

    const parsed = invoicingActionSchema.safeParse(input);

    return parsed.success ? await InvoicingService.perform(parsed.data, new Date()) : refused(NOT_UNDERSTOOD);
  } catch (error) {
    logger.error('An invoicing action failed', { err: error });

    return refused(FAILED);
  }
};
