import { render, screen } from '@testing-library/react';

import { exampleServices } from '@/components/blocks/example-docs';
import { loadPage } from '@/lib/load-page';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { pricingSeed } from '@/seed/pricing';

import ServicesPage from './page';

vi.mock('@/lib/load-page', () => ({ loadPage: vi.fn() }));
vi.mock('@/lib/repositories/GlobalsRepository', () => ({ GlobalsRepository: { pricing: vi.fn() } }));

describe('Services page', () => {
  beforeEach(() => {
    vi.mocked(loadPage).mockResolvedValue({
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
    vi.mocked(GlobalsRepository.pricing).mockResolvedValue({ id: 'pricing', ...pricingSeed });
  });

  it('renders the services page from the CMS', async () => {
    render(await ServicesPage());

    expect(loadPage).toHaveBeenCalledWith('services');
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
    vi.mocked(loadPage).mockResolvedValueOnce({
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
});
