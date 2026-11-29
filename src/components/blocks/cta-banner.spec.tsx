/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { CtaBanner } from './cta-banner';
import { ctaBannerExample } from './cta-banner.example';

describe('CtaBanner', () => {
  it('states the offer', () => {
    render(<CtaBanner {...ctaBannerExample} />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Send us your website.');
  });

  // The chosen board's band: the accent deepening toward the bottom right. Its button to the audit is orange (3e · 1).
  it('is the accent band of the design, with the orange audit button', () => {
    render(<CtaBanner {...ctaBannerExample} />);

    expect([
      screen.getByRole('region', { name: 'Send us your website.' }).querySelector('.from-accent.to-accent-deep') !==
        null,
      screen.getByRole('link').classList.contains('bg-orange'),
    ]).toEqual([true, true]);
  });

  // The accent outline is lost on the accent band; white is the one that shows there.
  it('outlines the focused audit button in white', () => {
    render(<CtaBanner {...ctaBannerExample} />);

    const cta = screen.getByRole('link', { name: 'Request a website audit' });

    expect([
      cta.classList.contains('focus-visible:outline-white'),
      cta.classList.contains('focus-visible:outline-accent'),
    ]).toEqual([true, false]);
  });

  it('keeps the white button on a band that leads elsewhere', () => {
    render(<CtaBanner {...ctaBannerExample} cta={{ label: 'Get in touch', href: '/contact' }} />);

    expect(screen.getByRole('link', { name: 'Get in touch' })).toHaveClass('bg-white');
  });

  it('draws the glyph beside the heading when one is set', () => {
    render(<CtaBanner {...ctaBannerExample} />);

    expect(screen.getByRole('region').querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws no glyph without one', () => {
    render(<CtaBanner {...ctaBannerExample} icon={null} />);

    expect(screen.getByRole('region').querySelector('svg')).toBeNull();
  });

  it('links the call to action', () => {
    render(<CtaBanner {...ctaBannerExample} />);

    expect(screen.getByRole('link', { name: 'Request a website audit' })).toHaveAttribute('href', '/audit');
  });

  it('leaves the body out when there is none', () => {
    render(<CtaBanner {...ctaBannerExample} body={null} />);

    expect(screen.queryByText(/recorded video/)).not.toBeInTheDocument();
  });
});
