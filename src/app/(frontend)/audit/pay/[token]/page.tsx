/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import type { Metadata } from 'next';

import { AuditCheckout } from '@/components/forms/audit-checkout';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { auditCheckoutSettings } from '@/lib/audit-checkout-settings';
import { getNonce } from '@/lib/nonce';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { turnstileSiteKey } from '@/lib/turnstile';
import { payTokenSchema } from '@/lib/validation/audit-payment';

export const metadata: Metadata = {
  title: 'Pay for your website audit',
  // Each page is one person's payment link; nothing here is for a crawler.
  robots: { index: false, follow: false },
};

/**
 * Where the thank-you's pay button leads without JavaScript, and where a
 * redirect-based payment method returns. No email links here. Keyed by the request's pay token, never its id; an unknown
 * token is a 404 like any other wrong URL. The page shows the request's
 * bill, which the audit payment service draws up: it reads no request and
 * works out no price of its own. Checkout itself decides whether to
 * show the form, the paid confirmation or, while audits are full, the
 * waitlist: this page never decides "full", because a requester whose own
 * payment took the last slot returns here. The page renders only at request
 * time: without `connection()` Cache Components prerenders a fallback shell
 * for the unknown token and meets Payload's clock on the way (see
 * `docs/lessons/react-nextjs/blocking-route-check-ignores-the-validation-level.md`).
 */
export default async function AuditPayPage({ params }: PageProps<'/audit/pay/[token]'>) {
  await connection();

  const { token } = await params;
  const parsed = payTokenSchema.safeParse(token);

  if (!parsed.success) {
    notFound();
  }

  const [bill, checkout, nonce] = await Promise.all([
    AuditPaymentService.bill(parsed.data),
    auditCheckoutSettings(),
    getNonce(),
  ]);

  if (!bill) {
    notFound();
  }

  const { businessName, websiteUrl, requester, promo, amount } = bill;

  return (
    <Container className="flex max-w-3xl flex-col gap-6 pt-9 md:pt-18">
      <Heading level={1} size="xl">
        Pay for your website audit
      </Heading>
      <Text size="lead" tone="muted">
        {businessName} · {websiteUrl}
      </Text>
      {promo ? (
        <Text tone="muted">
          Promo code {promo.code}: {promo.percent}% off
        </Text>
      ) : null}
      {checkout && amount !== undefined ? (
        <AuditCheckout
          payToken={parsed.data}
          publishableKey={checkout.publishableKey}
          amount={amount}
          whenFull={{ turnstileSiteKey: turnstileSiteKey(), nonce, prefill: requester }}
        />
      ) : (
        <p role="alert" className="rounded-md border border-red-700 p-4 font-semibold text-red-700">
          Payment is unavailable right now. Please call us.
        </p>
      )}
      <noscript>
        <p className="text-muted">Turn on JavaScript to pay here, or call us.</p>
      </noscript>
    </Container>
  );
}
