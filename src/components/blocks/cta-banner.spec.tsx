import { render, screen } from '@testing-library/react';

import { CtaBanner } from './cta-banner';
import { ctaBannerExample } from './cta-banner.example';

describe('CtaBanner', () => {
  it('states the offer', () => {
    render(<CtaBanner {...ctaBannerExample} />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Your website on a phone.');
  });

  it('links the call to action', () => {
    render(<CtaBanner {...ctaBannerExample} />);

    expect(screen.getByRole('link', { name: 'Get a free website audit' })).toHaveAttribute('href', '/audit');
  });

  it('leaves the body out when there is none', () => {
    render(<CtaBanner {...ctaBannerExample} body={null} />);

    expect(screen.queryByText(/recorded video/)).not.toBeInTheDocument();
  });
});
