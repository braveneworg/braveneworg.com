/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { headers } from 'next/headers';

import type { Metadata, ResolvingMetadata } from 'next';

import { RenderBlocks } from '@/components/blocks/render-blocks';
import { AuditForm } from '@/components/forms/audit-form';
import { AuditsFull } from '@/components/forms/audits-full';
import { PageJsonLd } from '@/components/seo/page-json-ld';
import { Container } from '@/components/ui/container';
import { auditCheckoutSettings } from '@/lib/audit-checkout-settings';
import { leadSource } from '@/lib/lead-source';
import { loadDocument } from '@/lib/load-document';
import { getNonce } from '@/lib/nonce';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { pageMetadata } from '@/lib/seo/page-metadata';
import { AuditCapacityService } from '@/lib/services/AuditCapacityService';
import { turnstileSiteKey } from '@/lib/turnstile';

export async function generateMetadata(_props: PageProps<'/audit'>, parent: ResolvingMetadata): Promise<Metadata> {
  return pageMetadata(await loadDocument(PagesRepository, 'audit'), parent);
}

/**
 * The audit page: its copy from the CMS, then the audit form. While every
 * audit slot is held the form is closed and the waitlist takes its place,
 * in the owner's words. That answer comes from the cached standing, so it
 * can trail a payment by a moment; the form's action asks again, fresh,
 * before it stores anything.
 */
export default async function AuditPage({ searchParams }: PageProps<'/audit'>) {
  const [page, query, requestHeaders, nonce, checkout, full] = await Promise.all([
    loadDocument(PagesRepository, 'audit'),
    searchParams,
    headers(),
    getNonce(),
    auditCheckoutSettings(),
    AuditCapacityService.full(),
  ]);

  return (
    <>
      <PageJsonLd page={page} nonce={nonce} />
      <RenderBlocks blocks={page.layout} />
      <Container className="pt-9 md:pt-18">
        {full ? (
          <AuditsFull
            heading={full.heading}
            message={full.message}
            turnstileSiteKey={turnstileSiteKey()}
            nonce={nonce}
          />
        ) : (
          <AuditForm
            source={leadSource(query, requestHeaders.get('referer'))}
            turnstileSiteKey={turnstileSiteKey()}
            nonce={nonce}
            checkout={checkout}
          />
        )}
      </Container>
    </>
  );
}
