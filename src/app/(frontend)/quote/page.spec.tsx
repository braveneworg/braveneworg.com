/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { headers } from 'next/headers';

import { render, screen } from '@testing-library/react';
import type { ResolvingMetadata } from 'next';

import { QuoteForm } from '@/components/forms/quote-form';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { PagesRepository } from '@/lib/repositories/PagesRepository';

import QuotePage, { generateMetadata } from './page';

vi.mock('@/lib/repositories/PagesRepository', () => ({ PagesRepository: { findBySlug: vi.fn() } }));
vi.mock('@/lib/repositories/GlobalsRepository', () => ({ GlobalsRepository: { siteSettings: vi.fn() } }));
vi.mock('@/components/forms/quote-form', () => ({ QuoteForm: vi.fn(() => <form aria-label="Request a quote" />) }));

const formProps = (): Parameters<typeof QuoteForm>[0] => {
  const props = vi.mocked(QuoteForm).mock.calls[0]?.[0];

  if (props === undefined) {
    throw new Error('QuoteForm was not rendered');
  }

  return props;
};

// What Next hands `generateMetadata`: the route's props, then the metadata
// the segments above resolved, the site card in it.
const SITE_CARD = [{ url: 'https://braveneworg.test/opengraph-image.png', width: 1200, height: 630 }];
const PARENT = Promise.resolve({ openGraph: { images: SITE_CARD } }) as unknown as ResolvingMetadata;

const props = (searchParams: Record<string, string | string[]> = {}): PageProps<'/quote'> =>
  ({ params: Promise.resolve({}), searchParams: Promise.resolve(searchParams) }) as PageProps<'/quote'>;

describe('Quote page', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
    vi.mocked(PagesRepository.findBySlug).mockResolvedValue({
      id: 'p9',
      slug: 'quote',
      title: 'Request a quote',
      layout: [{ id: 'b1', blockType: 'hero', heading: 'Request a quote' }],
      updatedAt: '',
      createdAt: '',
    });
    vi.mocked(GlobalsRepository.siteSettings).mockResolvedValue({
      id: 's1',
      businessName: 'Brave New Org, LLC',
      description: '',
      phone: '(919) 555-0100',
      email: 'web@example.com',
      locality: 'Wake Forest',
      region: 'NC',
    });
    vi.mocked(headers).mockResolvedValue(new Headers({ 'x-nonce': 'n0nce', referer: 'https://google.com/' }));
  });

  it('renders the quote page from the CMS, with the form under it', async () => {
    render(await QuotePage(props()));

    expect([
      screen.getByRole('heading', { level: 1 }).textContent,
      screen.getByRole('form').getAttribute('aria-label'),
    ]).toEqual(['Request a quote', 'Request a quote']);
  });

  it('loads the page whose slug is quote', async () => {
    await QuotePage(props());

    expect(vi.mocked(PagesRepository.findBySlug).mock.calls[0]?.[0]).toBe('quote');
  });

  it('passes the site key, the nonce and the fallback channels to the form', async () => {
    render(await QuotePage(props()));

    expect(formProps()).toMatchObject({
      turnstileSiteKey: '1x00000000000000000000AA',
      nonce: 'n0nce',
      email: 'web@example.com',
      phone: '(919) 555-0100',
    });
  });

  it('tells the form where the visitor came from', async () => {
    render(await QuotePage(props({ utm_source: 'google', utm_campaign: 'fall' })));

    expect(formProps().source).toEqual({
      utm_source: 'google',
      utm_campaign: 'fall',
      referrer: 'https://google.com/',
    });
  });

  // Decision: no audit band under the form, and the page's contact details stay in the footer.
  it('shows the form and nothing after it', async () => {
    render(await QuotePage(props()));

    expect(screen.getByRole('form').parentElement?.children).toHaveLength(1);
  });

  it('renders without Turnstile settings, so a missing key never breaks the page', async () => {
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', undefined);
    vi.mocked(headers).mockResolvedValue(new Headers());

    render(await QuotePage(props()));

    expect({ siteKey: formProps().turnstileSiteKey, nonce: formProps().nonce, source: formProps().source }).toEqual({
      siteKey: '',
      nonce: undefined,
      source: {},
    });
  });

  it('is titled from the CMS page', async () => {
    expect((await generateMetadata(props(), PARENT)).title).toBe('Request a quote');
  });

  // A page's own `openGraph` replaces the layout's, so the page carries the card on.
  it('shows the site card on a shared link', async () => {
    expect((await generateMetadata(props(), PARENT)).openGraph).toMatchObject({ images: SITE_CARD });
  });
});
