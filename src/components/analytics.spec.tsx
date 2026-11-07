import { render, screen } from '@testing-library/react';

import { Analytics } from './analytics';

vi.mock('@vercel/analytics/next', () => ({ Analytics: () => <div data-testid="vercel-analytics" /> }));

describe('Analytics', () => {
  it('renders Vercel Analytics when the flag says vercel', () => {
    vi.stubEnv('NEXT_PUBLIC_ANALYTICS', 'vercel');

    render(<Analytics />);

    expect(screen.getByTestId('vercel-analytics')).toBeInTheDocument();
  });

  it.each([undefined, 'off', 'Vercel', ''])('renders nothing when the flag is %j', (flag) => {
    vi.stubEnv('NEXT_PUBLIC_ANALYTICS', flag);

    const { container } = render(<Analytics />);

    expect(container).toBeEmptyDOMElement();
  });
});
