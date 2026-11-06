import { render, screen } from '@testing-library/react';

import { MobileActionBar } from './mobile-action-bar';

describe('MobileActionBar', () => {
  it('offers a call action', () => {
    render(<MobileActionBar phone="(919) 555-0100" />);

    expect(screen.getByRole('link', { name: 'Call' })).toHaveAttribute('href', 'tel:+19195550100');
  });

  it('offers the audit action', () => {
    render(<MobileActionBar phone="(919) 555-0100" />);

    expect(screen.getByRole('link', { name: 'Get audit' })).toHaveAttribute('href', '/audit');
  });

  it('sticks to the bottom on small screens and hides from md up', () => {
    render(<MobileActionBar phone="(919) 555-0100" />);

    expect(screen.getByRole('navigation', { name: 'Quick actions' })).toHaveClass('fixed', 'bottom-0', 'md:hidden');
  });
});
