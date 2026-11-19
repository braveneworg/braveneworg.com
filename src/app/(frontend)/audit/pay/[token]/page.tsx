import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import type { Metadata } from 'next';

import { AuditCheckout } from '@/components/forms/audit-checkout';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { auditCheckoutSettings } from '@/lib/audit-checkout-settings';
import { getNonce } from '@/lib/nonce';
import { discountedAmount, storedPromo } from '@/lib/promo-code';
import { AuditRequestsRepository } from '@/lib/repositories/AuditRequestsRepository';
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
 * token is a 404 like any other wrong URL. Checkout itself decides whether to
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

  const [request, checkout, nonce] = await Promise.all([
    AuditRequestsRepository.findByPayToken(parsed.data),
    auditCheckoutSettings(),
    getNonce(),
  ]);

  if (!request) {
    notFound();
  }

  // The percent was fixed when the request was stored; the price is read now,
  // as Checkout reads it, so this page and the charge can never disagree.
  const promo = storedPromo(request);

  return (
    <Container className="flex max-w-3xl flex-col gap-6 pt-9 md:pt-18">
      <Heading level={1} size="xl">
        Pay for your website audit
      </Heading>
      <Text size="lead" tone="muted">
        {request.businessName} · {request.websiteUrl}
      </Text>
      {promo ? (
        <Text tone="muted">
          Promo code {promo.code}: {promo.percent}% off
        </Text>
      ) : null}
      {checkout ? (
        <AuditCheckout
          payToken={parsed.data}
          publishableKey={checkout.publishableKey}
          amount={discountedAmount(checkout.amount, promo?.percent ?? 0)}
          whenFull={{
            turnstileSiteKey: turnstileSiteKey(),
            nonce,
            prefill: { email: request.email, ...(request.phone ? { phone: request.phone } : {}) },
          }}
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
