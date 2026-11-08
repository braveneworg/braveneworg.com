import { render, screen } from '@testing-library/react';

import { CtaBanner } from './cta-banner';
import { ctaBannerExample } from './cta-banner.example';

describe('CtaBanner', () => {
  it('states the offer', () => {
    render(<CtaBanner {...ctaBannerExample} />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Send us your website.');
  });

  // The chosen board's band: the accent deepening toward the bottom right, with a white button.
  it('is the accent band of the design, with a white button', () => {
    render(<CtaBanner {...ctaBannerExample} />);

    expect([
      screen.getByRole('region', { name: 'Send us your website.' }).querySelector('.from-accent.to-accent-deep') !==
        null,
      screen.getByRole('link').className.includes('bg-white'),
    ]).toEqual([true, true]);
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
