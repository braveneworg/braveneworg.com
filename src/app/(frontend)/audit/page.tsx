import { headers } from 'next/headers';

import type { Metadata } from 'next';

import { RenderBlocks } from '@/components/blocks/render-blocks';
import { AuditForm } from '@/components/forms/audit-form';
import { PageJsonLd } from '@/components/seo/page-json-ld';
import { Container } from '@/components/ui/container';
import { auditCheckoutSettings } from '@/lib/audit-checkout-settings';
import { auditSource } from '@/lib/audit-source';
import { loadDocument } from '@/lib/load-document';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { NONCE_HEADER } from '@/lib/security-headers';
import { pageMetadata } from '@/lib/seo/page-metadata';
import { turnstileSiteKey } from '@/lib/turnstile';

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await loadDocument(PagesRepository, 'audit'));
}

export default async function AuditPage({ searchParams }: PageProps<'/audit'>) {
  const [page, query, requestHeaders, checkout] = await Promise.all([
    loadDocument(PagesRepository, 'audit'),
    searchParams,
    headers(),
    auditCheckoutSettings(),
  ]);
  const nonce = requestHeaders.get(NONCE_HEADER) ?? undefined;

  return (
    <>
      <PageJsonLd page={page} nonce={nonce} />
      <RenderBlocks blocks={page.layout} />
      <Container className="pt-9 md:pt-18">
        <AuditForm
          source={auditSource(query, requestHeaders.get('referer'))}
          turnstileSiteKey={turnstileSiteKey()}
          nonce={nonce}
          checkout={checkout}
        />
      </Container>
    </>
  );
}
