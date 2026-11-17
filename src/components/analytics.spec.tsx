import { render, screen } from '@testing-library/react';

import { Analytics } from './analytics';

vi.mock('@vercel/analytics/next', () => ({ Analytics: () => <div data-testid="vercel-analytics" /> }));
vi.mock('./google-analytics', () => ({
  GoogleAnalytics: ({ id, nonce }: { id: string; nonce?: string }) => (
    <div data-testid="google-analytics" data-id={id} data-nonce={nonce} />
  ),
}));

describe('Analytics', () => {
  // Both switches start off, whatever the shell or the CI job has set: CI
  // sets a placeholder measurement ID for its whole job.
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_ANALYTICS', '');
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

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

  it('renders Google Analytics for the measurement ID the owner set, with the CSP nonce', () => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'G-AB12CD34EF');

    render(<Analytics nonce="abc123" />);

    expect(screen.getByTestId('google-analytics').dataset).toMatchObject({ id: 'G-AB12CD34EF', nonce: 'abc123' });
  });

  // Off by default: no banner and no third-party request unless the owner turns it on.
  it.each([undefined, '', 'off', 'UA-12345-1'])('leaves Google Analytics out when the ID is %j', (id) => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', id);

    const { container } = render(<Analytics />);

    expect(container).toBeEmptyDOMElement();
  });

  // The two are separate switches: one does not turn the other off.
  it('renders both when both are on', () => {
    vi.stubEnv('NEXT_PUBLIC_ANALYTICS', 'vercel');
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'G-AB12CD34EF');

    render(<Analytics />);

    expect([screen.queryByTestId('vercel-analytics'), screen.queryByTestId('google-analytics')]).not.toContain(null);
  });
});
