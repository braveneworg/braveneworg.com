/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Metadata, ResolvingMetadata } from 'next';

import { RenderBlocks } from '@/components/blocks/render-blocks';
import { ContactChannels } from '@/components/contact/contact-channels';
import { ContactForm } from '@/components/forms/contact-form';
import { PageJsonLd } from '@/components/seo/page-json-ld';
import { Container } from '@/components/ui/container';
import { loadDocument } from '@/lib/load-document';
import { getNonce } from '@/lib/nonce';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { pageMetadata } from '@/lib/seo/page-metadata';
import { turnstileSiteKey } from '@/lib/turnstile';

export async function generateMetadata(_props: PageProps<'/contact'>, parent: ResolvingMetadata): Promise<Metadata> {
  return pageMetadata(await loadDocument(PagesRepository, 'contact'), parent);
}

/** The CMS page's blocks, then the form, then the public email and phone from Site settings. */
export default async function ContactPage() {
  const [page, settings, nonce] = await Promise.all([
    loadDocument(PagesRepository, 'contact'),
    GlobalsRepository.siteSettings(),
    getNonce(),
  ]);

  return (
    <>
      <PageJsonLd page={page} nonce={nonce} />
      <RenderBlocks blocks={page.layout} />
      <Container className="flex flex-col gap-10 pt-9 md:pt-18">
        <ContactForm
          turnstileSiteKey={turnstileSiteKey()}
          nonce={nonce}
          email={settings.email}
          phone={settings.phone}
        />
        <ContactChannels email={settings.email} phone={settings.phone} />
      </Container>
    </>
  );
}
