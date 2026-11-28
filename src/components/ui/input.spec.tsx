/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { Input } from './input';

describe('Input', () => {
  it('renders a text input with the given attributes', () => {
    render(<Input aria-label="Business name" name="businessName" required />);

    expect(screen.getByRole('textbox', { name: 'Business name' })).toHaveAttribute('name', 'businessName');
  });

  it('is at least 44px tall for touch', () => {
    render(<Input aria-label="Phone" type="tel" />);

    expect(screen.getByRole('textbox', { name: 'Phone' })).toHaveClass('min-h-11');
  });

  it('shows the invalid state from aria-invalid', () => {
    render(<Input aria-label="Email" aria-invalid />);

    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAttribute('aria-invalid', 'true');
  });
});
