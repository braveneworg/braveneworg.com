import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MobileMenu } from './mobile-menu';

const NAV = [
  { label: 'Services', href: '/services' },
  { label: 'Work', href: '/work' },
];

const renderMenu = (): ReturnType<typeof userEvent.setup> => {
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
