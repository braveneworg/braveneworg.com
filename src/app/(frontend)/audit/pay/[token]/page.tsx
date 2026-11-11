import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import type { Metadata } from 'next';

import { AuditCheckout } from '@/components/forms/audit-checkout';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { auditCheckoutSettings } from '@/lib/audit-checkout-settings';
import { discountedAmount } from '@/lib/promo-code';
import { AuditRequestsRepository } from '@/lib/repositories/AuditRequestsRepository';
import { payTokenSchema } from '@/lib/validation/audit-payment';
import type { AuditRequest } from '@/payload-types';

interface StoredPromo {
  code: string;
  percent: number;
}

/**
 * The promo code a request was stored with, when it holds one. The percent
 * was fixed then; the price is read now, as Checkout reads it, so the number
 * on this page and the charge can never disagree.
 */
const promoOf = ({ promo }: AuditRequest): StoredPromo | undefined =>
  promo?.code && promo.percent ? { code: promo.code, percent: promo.percent } : undefined;

export const metadata: Metadata = {
  title: 'Pay for your website audit',
  // Each page is one person's payment link; nothing here is for a crawler.
  robots: { index: false, follow: false },
};

/**
 * The link in the confirmation email, and where a redirect-based payment
 * method returns. Keyed by the request's pay token, never its id; an unknown
 * token is a 404 like any other wrong URL. Checkout itself decides whether to
 * show the form or the paid confirmation. The page renders only at request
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

  const [request, checkout] = await Promise.all([
    AuditRequestsRepository.findByPayToken(parsed.data),
    auditCheckoutSettings(),
  ]);

  if (!request) {
    notFound();
  }

  const promo = promoOf(request);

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
