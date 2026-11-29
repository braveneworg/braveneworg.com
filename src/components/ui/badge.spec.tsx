/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { Badge } from './badge';

describe('Badge', () => {
  it('renders its label on the tint background', () => {
    render(<Badge>3 weeks</Badge>);

    expect(screen.getByText('3 weeks')).toHaveClass('bg-tint');
  });

  it('has the same soft corners as every chip in the design', () => {
    render(<Badge>3 weeks</Badge>);

    expect(screen.getByText('3 weeks')).toHaveClass('rounded-md');
  });
});
