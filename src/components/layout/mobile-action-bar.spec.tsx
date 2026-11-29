/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { MobileActionBar } from './mobile-action-bar';

describe('MobileActionBar', () => {
  // A printed page is the document alone: an invoice or an estimate a client keeps.
  it('is left off a printed page', () => {
    render(<MobileActionBar phone="(919) 555-0100" />);

    expect(screen.getByRole('navigation', { name: 'Quick actions' })).toHaveClass('print:hidden');
  });

  it('offers a call action', () => {
    render(<MobileActionBar phone="(919) 555-0100" />);

    expect(screen.getByRole('link', { name: 'Call' })).toHaveAttribute('href', 'tel:+19195550100');
  });

  // 3e · 2: a mark is orange, and on white that is the deeper one, as on the footer's handset. The button
  // itself stays the Call button: white, navy text.
  it('leads the Call button with an orange handset that is not read out', () => {
    render(<MobileActionBar phone="(919) 555-0100" />);

    const icon = screen.getByRole('link', { name: 'Call' }).querySelector('svg');

    expect([icon?.getAttribute('aria-hidden'), icon?.classList.contains('text-orange-deep')]).toEqual(['true', true]);
  });

  it('puts the handset to the left of the word', () => {
    render(<MobileActionBar phone="(919) 555-0100" />);

    const call = screen.getByRole('link', { name: 'Call' });

    expect(call.firstChild).toBe(call.querySelector('svg'));
  });

  it('offers the audit action', () => {
    render(<MobileActionBar phone="(919) 555-0100" />);

    expect(screen.getByRole('link', { name: 'Get audit' })).toHaveAttribute('href', '/audit');
  });

  // 3e · 1: the audit is the orange button, here as everywhere.
  it('draws Get audit in the orange', () => {
    render(<MobileActionBar phone="(919) 555-0100" />);

    expect(screen.getByRole('link', { name: 'Get audit' })).toHaveClass('bg-orange');
  });

  it('sticks to the bottom below lg and hides from lg up', () => {
    render(<MobileActionBar phone="(919) 555-0100" />);

    expect(screen.getByRole('navigation', { name: 'Quick actions' })).toHaveClass('fixed', 'bottom-0', 'lg:hidden');
  });
});
