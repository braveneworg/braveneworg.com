import { render, screen, within } from '@testing-library/react';

import { SiteFooter } from './site-footer';

const renderFooter = (): void => {
  render(
    <SiteFooter
      links={[{ label: 'Services', href: '/services' }]}
      externalLinks={[{ label: 'mkelley33.com', href: 'https://mkelley33.com' }]}
      towns={[{ name: 'Wake Forest', slug: 'wake-forest' }]}
      businessName="Brave New Org"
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

  it('lists the site links', () => {
    renderFooter();

    const nav = screen.getByRole('navigation', { name: 'Footer' });

    expect(within(nav).getByRole('link', { name: 'Services' })).toHaveAttribute('href', '/services');
  });

  it('links each town page', () => {
    renderFooter();

    expect(screen.getByRole('link', { name: 'Wake Forest' })).toHaveAttribute('href', '/web-design/wake-forest');
  });

  it('links the outside sites', () => {
    renderFooter();

    expect(screen.getByRole('link', { name: 'mkelley33.com' })).toHaveAttribute('href', 'https://mkelley33.com');
  });

  it('gives the phone and email as links', () => {
    renderFooter();

    expect([
      screen.getByRole('link', { name: '(919) 555-0100' }).getAttribute('href'),
      screen.getByRole('link', { name: 'hello@example.com' }).getAttribute('href'),
    ]).toEqual(['tel:+19195550100', 'mailto:hello@example.com']);
  });

  it('shows the location and legal line', () => {
    renderFooter();

    expect(screen.getByRole('contentinfo')).toHaveTextContent('Wake Forest, NC');
  });
});
