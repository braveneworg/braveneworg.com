/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { usePathname } from 'next/navigation';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MobileMenu } from './mobile-menu';

const NAV = [
  { label: 'Services', href: '/services' },
  { label: 'Work', href: '/work' },
];

const renderMenu = (pathname = '/'): ReturnType<typeof userEvent.setup> => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  render(<MobileMenu navItems={NAV} />);

  return userEvent.setup();
};

describe('MobileMenu', () => {
  it('starts closed', () => {
    renderMenu();

    expect(screen.queryByRole('navigation', { name: 'Main menu' })).not.toBeInTheDocument();
  });

  // The design's phone header is the logo and a Call button; the menu is the
  // one icon added so the other pages stay reachable, and it goes from md up.
  it('is an icon-only button that leaves from md up', () => {
    renderMenu();

    const button = screen.getByRole('button', { name: 'Menu' });

    expect([button.parentElement, screen.getByText('Menu')]).toEqual([
      expect.objectContaining({ className: expect.stringContaining('md:hidden') }),
      expect.objectContaining({ className: expect.stringContaining('sr-only') }),
    ]);
  });

  it('opens from the keyboard and reports it', async () => {
    const user = renderMenu();

    await user.tab();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('controls the panel it opens', async () => {
    const user = renderMenu();

    await user.click(screen.getByRole('button', { name: 'Menu' }));

    expect(screen.getByRole('navigation', { name: 'Main menu' })).toHaveAttribute(
      'id',
      screen.getByRole('button', { name: 'Menu' }).getAttribute('aria-controls')
    );
  });

  // The audit CTA is not repeated here: on a phone it is the sticky bar's
  // Get audit, and from md up it sits in the header itself.
  it('lists only the nav links once open', async () => {
    const user = renderMenu();

    await user.click(screen.getByRole('button', { name: 'Menu' }));

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(['Services', 'Work']);
  });

  it('names the current page for assistive technology', async () => {
    const user = renderMenu('/work/north-carolina-pro-services');

    await user.click(screen.getByRole('button', { name: 'Menu' }));

    expect(
      [screen.getByRole('link', { name: 'Work' }), screen.getByRole('link', { name: 'Services' })].map((link) =>
        link.getAttribute('aria-current')
      )
    ).toEqual(['page', null]);
  });

  // A phone has no hover, so the current page is the only item lit: the same
  // ring glow as the wide nav, drawn behind the label rather than the whole row.
  it('lights the current page with the ring glow behind its label', async () => {
    const user = renderMenu('/work');

    await user.click(screen.getByRole('button', { name: 'Menu' }));

    expect(
      [screen.getByText('Work'), screen.getByText('Services')].map((label) =>
        label.className.includes('before:nav-glow')
      )
    ).toEqual([true, false]);
  });

  it('lights nothing on a page outside the nav', async () => {
    const user = renderMenu('/audit');

    await user.click(screen.getByRole('button', { name: 'Menu' }));

    expect(
      screen.getAllByRole('link').map((link) => link.getAttribute('aria-current') ?? link.className)
    ).not.toContain('page');
  });

  // The panel ends in the header's own hairline, and its shadow falls on the
  // page below it only, never up into the header or out to the sides.
  it('closes with a hairline and a shadow that falls downward only', async () => {
    const user = renderMenu();

    await user.click(screen.getByRole('button', { name: 'Menu' }));

    const panel = screen.getByRole('navigation', { name: 'Main menu' });

    expect(panel).toHaveClass('border-b', 'border-ink-line', 'shadow-menu');
    expect(panel).not.toHaveClass('shadow-lg');
  });

  // The panel slides down and fades in; the OS reduced-motion setting zeroes
  // every animation in globals.css, so no check is needed here.
  it('animates the panel in', async () => {
    const user = renderMenu();

    await user.click(screen.getByRole('button', { name: 'Menu' }));

    expect(screen.getByRole('navigation', { name: 'Main menu' })).toHaveClass('animate-menu-in');
  });

  // The hamburger tweens into an X, so the icon has to be one element that
  // survives the toggle rather than two icons swapped.
  it('keeps one icon across the toggle so it can tween', async () => {
    const user = renderMenu();
    const button = screen.getByRole('button', { name: 'Menu' });
    const iconBefore = button.querySelector('[aria-hidden="true"]');

    await user.click(button);

    expect(button.querySelector('[aria-hidden="true"]')).toBe(iconBefore);
  });

  it('eases the icon bars in and out', () => {
    renderMenu();

    const bars = [...screen.getByRole('button', { name: 'Menu' }).querySelectorAll('[aria-hidden="true"] > *')];

    expect(bars.map((bar) => bar.className)).toEqual(
      Array.from({ length: 3 }, () => expect.stringContaining('ease-in-out'))
    );
  });

  it('closes on Escape and returns focus to the button', async () => {
    const user = renderMenu();

    await user.click(screen.getByRole('button', { name: 'Menu' }));
    await user.keyboard('{Escape}');

    expect(screen.getByRole('button', { name: 'Menu' })).toHaveFocus();
  });

  it('stays open on keys other than Escape', async () => {
    const user = renderMenu();

    await user.click(screen.getByRole('button', { name: 'Menu' }));
    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('navigation', { name: 'Main menu' })).toBeInTheDocument();
  });

  it('closes when the button is pressed again', async () => {
    const user = renderMenu();

    await user.click(screen.getByRole('button', { name: 'Menu' }));
    await user.click(screen.getByRole('button', { name: 'Menu' }));

    expect(screen.queryByRole('navigation', { name: 'Main menu' })).not.toBeInTheDocument();
  });

  it('closes after a link is followed', async () => {
    const user = renderMenu();

    await user.click(screen.getByRole('button', { name: 'Menu' }));
    await user.click(screen.getByRole('link', { name: 'Work' }));

    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  });
});

/** What a link shows of where it opens: its target, its `rel`, how many up-right arrows. */
const opening = (anchor: HTMLElement): (string | number | null)[] => [
  anchor.getAttribute('target'),
  anchor.getAttribute('rel'),
  anchor.querySelectorAll('svg.lucide-arrow-up-right').length,
];

// Owner decision (2026-11-21): Home is the first nav item. Every path is nested under `/`, so the link must be
// current on the home page alone, and on `/index`, the name production renders the home page under.
describe('MobileMenu with Home among its items', () => {
  const openAt = async (pathname: string): Promise<HTMLElement[]> => {
    vi.mocked(usePathname).mockReturnValue(pathname);
    render(<MobileMenu navItems={[{ label: 'Home', href: '/' }, ...NAV]} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Menu' }));

    return screen.getAllByRole('link');
  };

  const current = (links: HTMLElement[]): (string | null)[] => links.map((link) => link.getAttribute('aria-current'));

  it('lists Home first', async () => {
    expect((await openAt('/services')).map((link) => link.textContent)).toEqual(['Home', 'Services', 'Work']);
  });

  it('names Home as the current page on the home page', async () => {
    expect(current(await openAt('/'))).toEqual(['page', null, null]);
  });

  it('names Home as current on the first paint in production', async () => {
    expect(current(await openAt('/index'))).toEqual(['page', null, null]);
  });

  it('leaves Home unlit on every page below it', async () => {
    expect(current(await openAt('/work/north-carolina-pro-services'))).toEqual([null, null, 'page']);
  });

  it('lights Home with the ring glow behind its label on the home page', async () => {
    await openAt('/');

    expect(
      [screen.getByText('Home'), screen.getByText('Services')].map((label) =>
        label.className.includes('before:nav-glow')
      )
    ).toEqual([true, false]);
  });
});

// Owner rule (2026-11-21): an outside link opens in a new tab and ends in the up-right arrow, in the menu too.
describe('MobileMenu with an outside link among its items', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
  });

  const openWithOutside = async (): Promise<void> => {
    vi.mocked(usePathname).mockReturnValue('/');
    render(<MobileMenu navItems={[...NAV, { label: 'Portfolio', href: 'https://mkelley33.com' }]} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Menu' }));
  };

  it('opens it in a new tab, closed by the arrow', async () => {
    await openWithOutside();

    expect(opening(screen.getByRole('link', { name: 'Portfolio (opens in a new tab)' }))).toEqual([
      '_blank',
      'noopener',
      1,
    ]);
  });

  it('keeps the pages of this site in this tab', async () => {
    await openWithOutside();

    expect(['Services', 'Work'].map((name) => opening(screen.getByRole('link', { name })))).toEqual([
      [null, null, 0],
      [null, null, 0],
    ]);
  });
});
