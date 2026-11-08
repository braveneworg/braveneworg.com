import { render, screen } from '@testing-library/react';

import { ContactChannels } from './contact-channels';

describe('ContactChannels', () => {
  beforeEach(() => {
    render(<ContactChannels email="web@example.com" phone="(919) 555-0100" />);
  });

  it('links the public email as a mailto', () => {
    expect(screen.getByRole('link', { name: 'web@example.com' })).toHaveAttribute('href', 'mailto:web@example.com');
  });

  it('links the phone number as a tel', () => {
    expect(screen.getByRole('link', { name: '(919) 555-0100' })).toHaveAttribute('href', 'tel:+19195550100');
  });

  it('says what each one is for', () => {
    expect(screen.getByText('Or reach us directly')).toBeInTheDocument();
  });
});
