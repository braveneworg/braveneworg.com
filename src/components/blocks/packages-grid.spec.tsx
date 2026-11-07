import { render, screen, within } from '@testing-library/react';

import { exampleServices } from './example-docs';
import { PackagesGrid } from './packages-grid';
import { packagesGridExample } from './packages-grid.example';

describe('PackagesGrid', () => {
  it('shows one card per service, titled with a link to its page', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(
      screen
        .getAllByRole('heading', { level: 3 })
        .map((heading) => within(heading).getByRole('link').getAttribute('href'))
    ).toEqual(['/services/launch-site', '/services/rebuild', '/services/growth-site']);
  });

  it('shows each price exactly as written', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(screen.getAllByText(/^from \$/).map((node) => node.textContent)).toEqual([
      'from $4,500',
      'from $8,500',
      'from $14,000',
    ]);
  });

  it('shows each timeline', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(screen.getByText('4–6 weeks')).toBeInTheDocument();
  });

  it('lists tiers for a plan that has them', () => {
    const carePlan = exampleServices.filter(({ slug }) => slug === 'care-plan');

    render(<PackagesGrid blockType="packagesGrid" heading="Care" services={carePlan} />);

    expect(screen.getByRole('list', { name: 'Care Plan tiers' })).toHaveTextContent(
      'Essential$149/moPlus$299/mo5 hrs, priority response'
    );
  });

  it('skips services the read did not populate', () => {
    render(<PackagesGrid blockType="packagesGrid" heading="Packages" services={['unpopulated-id']} />);

    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
  });

  it('links the section CTA', () => {
    render(<PackagesGrid {...packagesGridExample} />);

    expect(screen.getByRole('link', { name: 'See every package' })).toHaveAttribute('href', '/services');
  });

  it('shows the intro under the heading when there is one', () => {
    render(<PackagesGrid {...packagesGridExample} intro="Fixed prices. No hourly work." />);

    expect(screen.getByText('Fixed prices. No hourly work.')).toBeInTheDocument();
  });
});
