/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { headers } from 'next/headers';

import type { Metadata, ResolvingMetadata } from 'next';

import { RenderBlocks } from '@/components/blocks/render-blocks';
import { QuoteForm } from '@/components/forms/quote-form';
import { PageJsonLd } from '@/components/seo/page-json-ld';
import { Container } from '@/components/ui/container';
import { leadSource } from '@/lib/lead-source';
import { loadDocument } from '@/lib/load-document';
import { getNonce } from '@/lib/nonce';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { pageMetadata } from '@/lib/seo/page-metadata';
import { turnstileSiteKey } from '@/lib/turnstile';

export async function generateMetadata(_props: PageProps<'/quote'>, parent: ResolvingMetadata): Promise<Metadata> {
  return pageMetadata(await loadDocument(PagesRepository, 'quote'), parent);
}

/**
 * The quote page: the CMS page's blocks, then the quote form. The public
 * email and the phone from Site settings go to the form, which offers them
 * when a send fails; nothing follows the form.
 */
export default async function QuotePage({ searchParams }: PageProps<'/quote'>) {
  const [page, settings, query, requestHeaders, nonce] = await Promise.all([
    loadDocument(PagesRepository, 'quote'),
    GlobalsRepository.siteSettings(),
    searchParams,
    headers(),
    getNonce(),
  ]);

  return (
    <>
      <PageJsonLd page={page} nonce={nonce} />
      <RenderBlocks blocks={page.layout} />
      <Container className="pt-9 md:pt-18">
        <QuoteForm
          source={leadSource(query, requestHeaders.get('referer'))}
          turnstileSiteKey={turnstileSiteKey()}
          nonce={nonce}
          email={settings.email}
          phone={settings.phone}
        />
      </Container>
    </>
  );
}
