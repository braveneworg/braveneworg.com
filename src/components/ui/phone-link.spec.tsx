import { render, screen } from '@testing-library/react';

import { PhoneLink } from './phone-link';

describe('PhoneLink', () => {
  it('dials the number it shows', () => {
    render(<PhoneLink phone="(919) 555-0100" />);

    expect(screen.getByRole('link', { name: '(919) 555-0100' })).toHaveAttribute('href', 'tel:+19195550100');
  });

  it('can show a label in place of the number', () => {
    render(<PhoneLink phone="(919) 555-0100">Call</PhoneLink>);

    expect(screen.getByRole('link', { name: 'Call' })).toHaveAttribute('href', 'tel:+19195550100');
  });
});
