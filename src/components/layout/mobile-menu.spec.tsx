import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MobileMenu } from './mobile-menu';

const NAV = [
  { label: 'Services', href: '/services' },
  { label: 'Work', href: '/work' },
];

const renderMenu = (): ReturnType<typeof userEvent.setup> => {
  render(<MobileMenu navItems={NAV} cta={{ label: 'Get a free website audit', href: '/audit' }} />);

  return userEvent.setup();
};

describe('MobileMenu', () => {
  it('starts closed', () => {
    renderMenu();

    expect(screen.queryByRole('navigation', { name: 'Main menu' })).not.toBeInTheDocument();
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

  it('lists the nav links and the CTA once open', async () => {
    const user = renderMenu();

    await user.click(screen.getByRole('button', { name: 'Menu' }));

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Services',
      'Work',
      'Get a free website audit',
    ]);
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
