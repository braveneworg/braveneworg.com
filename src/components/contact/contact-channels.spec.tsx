/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
