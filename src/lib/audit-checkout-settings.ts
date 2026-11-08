import 'server-only';

import type { AuditCheckoutSettings } from '@/components/forms/audit-form';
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
