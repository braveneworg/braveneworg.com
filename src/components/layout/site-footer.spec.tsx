import { render, screen, within } from '@testing-library/react';

import { SiteFooter } from './site-footer';

const renderFooter = (towns = [{ name: 'Wake Forest', slug: 'wake-forest' }]): void => {
  render(
    <SiteFooter
      links={[{ label: 'Services', href: '/services' }]}
      externalLinks={[{ label: 'mkelley33.com', href: 'https://mkelley33.com' }]}
      towns={towns}
      legal="Brave New Org"
      phone="(919) 555-0100"
      email="hello@example.com"
      locality="Wake Forest"
      region="NC"
    />
  );
};

describe('SiteFooter', () => {
  it('is the page footer landmark', () => {
    renderFooter();

    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  // The phone design closes on a quiet white footer above the action bar; the
  // desktop design on a navy band in three columns.
  it('is white on a phone and navy from md up', () => {
    renderFooter();

    expect(screen.getByRole('contentinfo')).toHaveClass('bg-white', 'md:bg-ink');
  });

  it('clears the fixed action bar below lg', () => {
    renderFooter();

    expect(screen.getByRole('contentinfo')).toHaveClass('pb-28', 'lg:pb-12');
  });

  it('lists the site links under Company', () => {
    renderFooter();

    const nav = screen.getByRole('navigation', { name: 'Footer' });

    expect([
      within(nav).getByText('Company'),
      within(nav).getByRole('link', { name: 'Services' }).getAttribute('href'),
    ]).toEqual([expect.anything(), '/services']);
  });

  it('links each town page in the service area', () => {
    renderFooter();

    expect(screen.getByRole('link', { name: 'Wake Forest' })).toHaveAttribute('href', '/web-design/wake-forest');
  });

  it('reads the service area as one sentence', () => {
    renderFooter([
      { name: 'Wake Forest', slug: 'wake-forest' },
      { name: 'Raleigh', slug: 'raleigh' },
      { name: 'Durham', slug: 'durham' },
    ]);

    expect(screen.getByText('Service area').nextElementSibling).toHaveTextContent(
      'Serving Wake Forest, Raleigh and Durham.'
    );
  });

  it('links the outside sites with the company links', () => {
    renderFooter();

    expect(
      within(screen.getByRole('navigation', { name: 'Footer' })).getByRole('link', { name: 'mkelley33.com' })
    ).toHaveAttribute('href', 'https://mkelley33.com');
  });

  it('gives the phone and email as links', () => {
    renderFooter();

    expect([
      screen.getByRole('link', { name: '(919) 555-0100' }).getAttribute('href'),
      screen.getByRole('link', { name: 'hello@example.com' }).getAttribute('href'),
    ]).toEqual(['tel:+19195550100', 'mailto:hello@example.com']);
  });

  it('shows the legal line and the location', () => {
    renderFooter();

    expect(screen.getByRole('contentinfo')).toHaveTextContent('Brave New Org · Wake Forest, NC');
  });
});
