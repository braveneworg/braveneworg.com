/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen, within } from '@testing-library/react';

import { SiteHeader } from './site-header';

const NAV = [
  { label: 'Services', href: '/services' },
  { label: 'Work', href: '/work' },
];

const renderHeader = (): void => {
  render(
    <SiteHeader navItems={NAV} cta={{ label: 'Request a website audit', href: '/audit' }} phone="(919) 555-0100" />
  );
};

describe('SiteHeader', () => {
  // A printed page is the document alone: an invoice or an estimate a client keeps.
  it('is left off a printed page', () => {
    renderHeader();

    expect(screen.getByRole('banner')).toHaveClass('print:hidden');
  });

  it('is a navy band', () => {
    renderHeader();

    expect(screen.getByRole('banner')).toHaveClass('bg-ink', 'text-white');
  });

  // Pinned to the top; the page scrolls behind it. Above the content and the
  // action bar, below the skip link's focus layer.
  it('stays at the top while the page scrolls behind it', () => {
    renderHeader();

    expect(screen.getByRole('banner')).toHaveClass('sticky', 'top-0', 'z-40');
  });

  // The letterhead rule of the chosen boards: 3px across the very top of the page. Orange since 3e · 2.
  it('opens the page with the orange letterhead rule', () => {
    renderHeader();

    expect(screen.getByRole('banner')).toHaveClass('border-t-[3px]', 'border-t-orange');
  });

  // 3e · 1: the audit is the one orange button. The Call button beside it keeps the accent.
  it('draws the audit CTA in the orange and leaves the Call button in the accent', () => {
    renderHeader();

    expect([
      screen.getByRole('link', { name: 'Request a website audit' }).classList.contains('bg-orange'),
      screen.getByRole('link', { name: 'Call (919) 555-0100' }).classList.contains('bg-accent'),
      screen.getByRole('link', { name: 'Call (919) 555-0100' }).classList.contains('bg-orange'),
    ]).toEqual([true, true, false]);
  });

  // The accent outline is lost on navy; white is the one that shows there.
  it('outlines the focused audit CTA in white', () => {
    renderHeader();

    const cta = screen.getByRole('link', { name: 'Request a website audit' });

    expect([
      cta.classList.contains('focus-visible:outline-white'),
      cta.classList.contains('focus-visible:outline-accent'),
    ]).toEqual([true, false]);
  });

  // The owner's addition to the boards: a 1px rule in the on-navy outline colour.
  it('closes with a hairline in the on-navy outline colour', () => {
    renderHeader();

    expect(screen.getByRole('banner')).toHaveClass('border-b', 'border-ink-line');
  });

  // The owner's second addition: a frosted strip, 1rem tall, hanging below
  // the hairline. Content scrolling behind it shows through blurred, a hint
  // that the page continues above. It takes no clicks and needs no script.
  it('hangs a frosted strip below the hairline that content shows through', () => {
    renderHeader();

    expect(screen.getByRole('banner')).toHaveClass(
      'after:pointer-events-none',
      'after:absolute',
      'after:inset-x-0',
      'after:top-full',
      'after:mt-px',
      'after:h-4',
      'after:bg-ink/10',
      'after:backdrop-blur-xs'
    );
  });

  // At 375px the two groups wrapped onto two rows. On a phone the row never
  // wraps and the name gives way first; from md up the row may wrap, as the
  // design's tablet board does.
  it('keeps the logo, Call and menu on one line on a phone', () => {
    renderHeader();

    const row = screen.getByRole('banner').firstElementChild;
    const name = screen.getByText('Brave New Org');

    expect([row?.className, name.className]).toEqual([
      expect.stringMatching(/\bflex-nowrap\b.*\bmd:flex-wrap\b|\bmd:flex-wrap\b.*\bflex-nowrap\b/),
      expect.stringContaining('truncate'),
    ]);
  });

  it('links the logo home', () => {
    renderHeader();

    expect(screen.getByRole('link', { name: 'Brave New Org home' })).toHaveAttribute('href', '/');
  });

  // The mark's glow rests at every width on the home page until the nav holds a Home link of its own; from then
  // on that link is lit from md up and the mark rests dark there. The setup's pathname is the home page.
  it.each([
    ['no Home link', NAV, false],
    ['a Home link', [{ label: 'Home', href: '/' }, ...NAV], true],
  ])('tells the logo that the nav has %s', (_, navItems, restsDarkFromMd) => {
    render(<SiteHeader navItems={navItems} cta={{ label: 'Request a website audit', href: '/audit' }} phone="" />);

    const glowBox = screen.getByRole('link', { name: 'Brave New Org home' }).querySelector('img')?.parentElement;

    expect(glowBox?.classList.contains('md:before:opacity-0')).toBe(restsDarkFromMd);
  });

  // The vector mark carries its own ring; `BrandLink`'s spec covers the rest.
  it('draws the vector logo in the brand link', () => {
    renderHeader();

    expect(screen.getByRole('link', { name: 'Brave New Org home' }).querySelector('img')).toHaveAttribute(
      'src',
      '/imgs/bno.svg'
    );
  });

  // The nav itself (order, current page, the glow) is MainNav's; the header passes the global's items through.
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

  // The phone design says "Call" on a filled button; the desktop shows the
  // number in an outlined one. Both read "Call (919) 555-0100".
  it('says Call on a phone and shows the number from md up', () => {
    renderHeader();

    const link = screen.getByRole('link', { name: 'Call (919) 555-0100' });

    expect([within(link).getByText('Call'), within(link).getByText('(919) 555-0100')]).toEqual([
      expect.objectContaining({ className: expect.stringContaining('md:sr-only') }),
      expect.objectContaining({ className: expect.stringContaining('md:not-sr-only') }),
    ]);
  });

  // The header's CTA is the only one it renders: the phone menu lists the
  // pages alone, since the sticky bar already offers Get audit on a phone.
  it('carries the audit CTA from md up, once', () => {
    renderHeader();

    expect(screen.getByRole('link', { name: 'Request a website audit' })).toHaveAttribute('href', '/audit');
  });

  it('offers a menu button for small screens', () => {
    renderHeader();

    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  });
});
