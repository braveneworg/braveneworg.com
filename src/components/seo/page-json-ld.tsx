/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { HOME_SLUG, pagePath } from '@/lib/routes';
import { breadcrumbList, faqPageFromLayout, type JsonLdNode } from '@/lib/seo/json-ld';
import type { Page } from '@/payload-types';

import { JsonLd } from './json-ld';

interface PageJsonLdProps {
  page: Page;
  nonce?: string;
}

/** FAQPage markup for any FAQ in the layout, and a breadcrumb trail for any page but home. */
export const PageJsonLd = ({ page, nonce }: PageJsonLdProps) => {
  const nodes: JsonLdNode[] = [];
  const faq = faqPageFromLayout(page.layout);

  if (faq) {
    nodes.push(faq);
  }

  if (page.slug !== HOME_SLUG) {
    nodes.push(
      breadcrumbList([
        { name: 'Home', path: '/' },
        { name: page.title, path: pagePath(page.slug) },
      ])
    );
  }

  return nodes.length > 0 ? <JsonLd data={nodes} nonce={nonce} /> : null;
};
