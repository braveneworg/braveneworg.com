/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import type { AuditCheckoutSettings } from '@/lib/audit-payment';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';

/**
 * What the browser needs to open Checkout, or `undefined` when payment is not
 * configured (no publishable key) or the audit has no price. A page never
 * fails for want of Stripe: the form still takes the request.
 */
export const auditCheckoutSettings = async (): Promise<AuditCheckoutSettings | undefined> => {
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

  if (!publishableKey) {
    return undefined;
  }

  try {
    return { publishableKey, amount: await AuditPaymentService.price() };
  } catch {
    return undefined;
  }
};
