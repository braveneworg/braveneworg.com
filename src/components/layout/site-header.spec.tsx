import { render, screen, within } from '@testing-library/react';

import { SiteHeader } from './site-header';

const NAV = [
  { label: 'Services', href: '/services' },
  { label: 'Work', href: '/work' },
];

const renderHeader = (): void => {
  render(
    <SiteHeader navItems={NAV} cta={{ label: 'Get a free website audit', href: '/audit' }} phone="(919) 555-0100" />
  );
};

describe('SiteHeader', () => {
  it('links the logo home', () => {
    renderHeader();

    expect(screen.getByRole('link', { name: 'Brave New Org home' })).toHaveAttribute('href', '/');
  });

  it('lists the nav items from the header global', () => {
    renderHeader();

    const nav = screen.getByRole('navigation', { name: 'Main' });

    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'))
    ).toEqual(['/services', '/work']);
  });

  it('shows the phone number as a tel: link on every screen size', () => {
    renderHeader();

    expect(screen.getByRole('link', { name: 'Call (919) 555-0100' })).toHaveAttribute('href', 'tel:+19195550100');
  });

  it('carries the audit CTA', () => {
    renderHeader();

    expect(screen.getAllByRole('link', { name: 'Get a free website audit' })[0]).toHaveAttribute('href', '/audit');
  });

  it('offers a menu button for small screens', () => {
    renderHeader();

    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  });
});
