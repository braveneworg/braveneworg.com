/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { cache } from 'react';

import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import type { Metadata } from 'next';

import { type InvoiceCheckoutSettings, InvoiceDetail } from '@/components/invoicing/invoice-detail';
import { Container } from '@/components/ui/container';
import { isAdminSession } from '@/lib/admin-session';
import { getNonce } from '@/lib/nonce';
import { DocumentPageService, type InvoicePage as InvoicePageData } from '@/lib/services/DocumentPageService';
import { turnstileSiteKey } from '@/lib/turnstile';
import { documentTokenSchema } from '@/lib/validation/invoicing';

/**
 * What the page behind a token shows, read once for the metadata and the
 * page. Only the token opens it: anything not shaped like one answers
 * nothing before the database is asked. A request signed in to the admin is
 * shown a draft as a preview; to everyone else a draft does not exist.
 */
const loadInvoicePage = cache(async (token: string): Promise<InvoicePageData | null> => {
  const parsed = documentTokenSchema.safeParse(token);

  return parsed.success ? DocumentPageService.invoice(parsed.data, { preview: await isAdminSession() }) : null;
});

// Each page is one client's invoice; nothing here is for a crawler, whatever the site's indexing switch says.
const ROBOTS = { index: false, follow: false };

/** The title is the invoice number: the browser names a printed or saved copy after it. */
export async function generateMetadata({ params }: PageProps<'/invoice/[token]'>): Promise<Metadata> {
  await connection();

  const page = await loadInvoicePage((await params).token);

  return { title: page ? `Invoice ${page.invoice.number}` : 'Invoice', robots: ROBOTS };
}

/** What the pay button needs, or nothing when Stripe or Turnstile is not set up: the invoice then says who to call. */
const checkoutSettings = async (token: string): Promise<InvoiceCheckoutSettings | undefined> => {
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const siteKey = turnstileSiteKey();

  return publishableKey && siteKey
    ? { token, publishableKey, turnstileSiteKey: siteKey, nonce: await getNonce() }
    : undefined;
};

/**
 * The invoice page (GLOSSARY.md): where a client reads an invoice and pays
 * it, reached only by the link their email carries, and where a
 * redirect-based payment method returns. The page reads no invoice and works
 * out nothing itself: `DocumentPageService` answers what to show. It is in
 * no sitemap. It renders only at request time: without `connection()` Cache
 * Components prerenders a fallback shell for a token it does not have and
 * meets Payload's clock on the way
 * (`docs/lessons/react-nextjs/blocking-route-check-ignores-the-validation-level.md`).
 */
export default async function InvoicePage({ params }: PageProps<'/invoice/[token]'>) {
  await connection();

  const { token } = await params;
  const page = await loadInvoicePage(token);

  if (!page) {
    notFound();
  }

  return (
    <Container className="max-w-3xl pt-9 md:pt-18">
      <InvoiceDetail invoice={page.invoice} standing={page.standing} checkout={await checkoutSettings(token)} />
    </Container>
  );
}
