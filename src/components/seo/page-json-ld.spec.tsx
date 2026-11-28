/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render } from '@testing-library/react';

import { faqExample } from '@/components/blocks/faq.example';
import type { Page } from '@/payload-types';

import { PageJsonLd } from './page-json-ld';

const page = (overrides: Partial<Page>): Page => ({
  id: 'p1',
  title: 'Services',
  slug: 'services',
  layout: [{ blockType: 'hero', heading: 'Services' }],
  updatedAt: '',
  createdAt: '',
  ...overrides,
});

const graphs = (container: HTMLElement): { '@type': string }[] =>
  JSON.parse(container.querySelector('script')?.textContent ?? '[]');

describe('PageJsonLd', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');
  });

  it('gives a CMS page a breadcrumb trail from home', () => {
    const { container } = render(<PageJsonLd page={page({})} />);

    expect(graphs(container).map((graph) => graph['@type'])).toEqual(['BreadcrumbList']);
  });

  it('adds FAQPage markup when the layout has an FAQ', () => {
    const { container } = render(<PageJsonLd page={page({ layout: [faqExample] })} nonce="n0nce" />);

    expect(graphs(container).map((graph) => graph['@type'])).toEqual(['FAQPage', 'BreadcrumbList']);
  });

  it('renders nothing for the home page without an FAQ', () => {
    const { container } = render(<PageJsonLd page={page({ slug: 'home', title: 'Home' })} />);

    expect(container).toBeEmptyDOMElement();
  });
});
