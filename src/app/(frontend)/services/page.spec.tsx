/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';
import type { ResolvingMetadata } from 'next';

import { exampleServices } from '@/components/blocks/example-docs';
import { faqExample } from '@/components/blocks/faq.example';
import { quoteBandExample } from '@/components/blocks/quote-band.example';
import { PLAN_PRICES } from '@/lib/price-tokens';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import type { Page } from '@/payload-types';
import { pricingSeed } from '@/seed/pricing';

import ServicesPage, { generateMetadata } from './page';

vi.mock('@/lib/repositories/PagesRepository', () => ({ PagesRepository: { findBySlug: vi.fn() } }));
vi.mock('@/lib/repositories/GlobalsRepository', () => ({ GlobalsRepository: { pricing: vi.fn() } }));

// The quote band reads Site settings before it draws, which a browser-side render cannot wait for: the stand-in
// draws the same band with fixed details. `site-quote-band.spec.tsx` holds the read.
vi.mock('@/components/blocks/site-quote-band', async () => {
  const { QuoteBand } = await import('@/components/blocks/quote-band');

  return {
    SiteQuoteBand: (block: Parameters<typeof QuoteBand>[0]) => (
      <QuoteBand {...block} phone="(919) 555-0100" email="web@example.com" />
    ),
  };
});

/** The page's named bands, top to bottom. */
const bands = (): (string | null)[] =>
  screen.getAllByRole('region').map((region) => {
    const labelledBy = region.getAttribute('aria-labelledby');

    return (
      region.getAttribute('aria-label') ??
      (labelledBy ? document.getElementById(labelledBy) : null)?.textContent ??
      null
    );
  });

type Block = Page['layout'][number];

const HERO: Block = { id: 'b1', blockType: 'hero', heading: 'Services' };
const PACKAGES: Block = { id: 'b2', blockType: 'packagesGrid', heading: 'Packages', services: exampleServices };
const QUOTE_BAND: Block = { ...quoteBandExample, id: 'b3' };
const QUESTIONS: Block = { ...faqExample, id: 'b4' };

const servicesPage = (layout: Page['layout']): Page => ({
  id: 'p2',
  slug: 'services',
  title: 'Services',
  layout,
  updatedAt: '',
  createdAt: '',
});

// What Next hands `generateMetadata`: the route's props, then the metadata
// the segments above resolved, the site card in it.
const SITE_CARD = [{ url: 'https://braveneworg.test/opengraph-image.png', width: 1200, height: 630 }];
const PROPS = { params: Promise.resolve({}), searchParams: Promise.resolve({}) } as PageProps<'/services'>;
const PARENT = Promise.resolve({ openGraph: { images: SITE_CARD } }) as unknown as ResolvingMetadata;

describe('Services page', () => {
  beforeEach(() => {
    vi.mocked(PagesRepository.findBySlug).mockResolvedValue({
      id: 'p2',
      slug: 'services',
      title: 'Services',
      layout: [
        { id: 'b1', blockType: 'hero', heading: 'Services' },
        { id: 'b2', blockType: 'packagesGrid', heading: 'Packages', services: exampleServices },
      ],
      updatedAt: '',
      createdAt: '',
    });
    vi.mocked(GlobalsRepository.pricing).mockResolvedValue({ id: 'pricing', ...PLAN_PRICES, ...pricingSeed });
  });

  it('renders the services page from the CMS', async () => {
    render(await ServicesPage());

    expect(PagesRepository.findBySlug).toHaveBeenCalledWith('services', { draft: false });
  });

  it('shows the plan prices', async () => {
    render(await ServicesPage());

    expect(
      ['from $4,500', 'from $8,500', 'from $14,000', '$149/mo', '$299/mo'].map(
        (price) => screen.getAllByText(price).length > 0
      )
    ).toEqual([true, true, true, true, true]);
  });

  it('lists the add-ons from the pricing global', async () => {
    render(await ServicesPage());

    expect(screen.getByRole('region', { name: 'Add-ons' })).toHaveTextContent('Online booking$750');
  });

  it('places the add-ons right after the packages', async () => {
    render(await ServicesPage());

    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'Packages',
      'Add-ons',
    ]);
  });

  // Owner decision (2026-11-22): the quote band is flush under the packages'
  // paper band on this page too, so the add-ons follow the band.
  it('keeps a quote band flush under the packages, with the add-ons after it', async () => {
    vi.mocked(PagesRepository.findBySlug).mockResolvedValueOnce(servicesPage([HERO, PACKAGES, QUOTE_BAND, QUESTIONS]));

    render(await ServicesPage());

    expect(bands()).toEqual(['Packages', 'Request a quote', 'Add-ons', faqExample.heading]);
  });

  it('leaves the add-ons right after the packages when the quote band stands elsewhere', async () => {
    vi.mocked(PagesRepository.findBySlug).mockResolvedValueOnce(servicesPage([HERO, PACKAGES, QUESTIONS, QUOTE_BAND]));

    render(await ServicesPage());

    expect(bands()).toEqual(['Packages', 'Add-ons', faqExample.heading, 'Request a quote']);
  });

  it('closes the page with the add-ons when the layout has no packages block', async () => {
    vi.mocked(PagesRepository.findBySlug).mockResolvedValueOnce({
      id: 'p2',
      slug: 'services',
      title: 'Services',
      layout: [{ id: 'b1', blockType: 'hero', heading: 'Services' }],
      updatedAt: '',
      createdAt: '',
    });

    render(await ServicesPage());

    expect(screen.getAllByRole('heading').map((heading) => heading.textContent)).toEqual(['Services', 'Add-ons']);
  });

  it('is titled from the CMS page', async () => {
    expect((await generateMetadata(PROPS, PARENT)).title).toBe('Services');
  });

  // A page's own `openGraph` replaces the layout's, so the page carries the card on.
  it('shows the site card on a shared link', async () => {
    expect((await generateMetadata(PROPS, PARENT)).openGraph).toMatchObject({ images: SITE_CARD });
  });

  it('carries breadcrumb structured data', async () => {
    const { container } = render(await ServicesPage());

    expect(container.querySelector('script[type="application/ld+json"]')?.textContent).toContain('BreadcrumbList');
  });
});
