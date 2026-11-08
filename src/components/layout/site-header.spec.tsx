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

  // The letterhead rule of the chosen boards: 3px of the accent across the very top of the page.
  it('opens the page with the accent letterhead rule', () => {
    renderHeader();

    expect(screen.getByRole('banner')).toHaveClass('border-t-[3px]', 'border-t-accent');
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

  it('draws the logo as a circle in a white ring', () => {
    renderHeader();

    expect(screen.getByRole('link', { name: 'Brave New Org home' }).querySelector('img')).toHaveClass(
      'rounded-full',
      'border-white'
    );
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

  // On hover only the underline colours, in the steel blue the footer's links use.
  it('underlines a hovered nav link in the footer links colour, leaving the text white', () => {
    renderHeader();

    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Work' })).toHaveClass(
      'text-white',
      'hover:underline',
      'decoration-ink-line'
    );
  });

  it('shows the nav from md up and leaves the phone to the menu button', () => {
    renderHeader();

    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveClass('hidden', 'md:block');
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
