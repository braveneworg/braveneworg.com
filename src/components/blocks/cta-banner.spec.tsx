import { render, screen } from '@testing-library/react';

import { CtaBanner } from './cta-banner';
import { ctaBannerExample } from './cta-banner.example';

describe('CtaBanner', () => {
  it('states the offer', () => {
    render(<CtaBanner {...ctaBannerExample} />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Send us your website.');
  });

  it('is the accent band of the design, with a white button', () => {
    render(<CtaBanner {...ctaBannerExample} />);

    expect([
      screen.getByRole('region', { name: 'Send us your website.' }).querySelector('.bg-accent') !== null,
      screen.getByRole('link').className.includes('bg-white'),
    ]).toEqual([true, true]);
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
