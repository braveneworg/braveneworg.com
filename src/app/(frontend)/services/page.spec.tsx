import { render, screen } from '@testing-library/react';
import type { ResolvingMetadata } from 'next';

import { exampleServices } from '@/components/blocks/example-docs';
import { PLAN_PRICES } from '@/lib/price-tokens';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { pricingSeed } from '@/seed/pricing';

import ServicesPage, { generateMetadata } from './page';

vi.mock('@/lib/repositories/PagesRepository', () => ({ PagesRepository: { findBySlug: vi.fn() } }));
vi.mock('@/lib/repositories/GlobalsRepository', () => ({ GlobalsRepository: { pricing: vi.fn() } }));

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
