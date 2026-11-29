/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { Container } from './container';

describe('Container', () => {
  // 1200px of content inside 40px gutters from `md` up, 20px gutters on a phone.
  it('centres its children at the site width', () => {
    render(<Container>Content</Container>);

    expect(screen.getByText('Content')).toHaveClass('mx-auto', 'max-w-7xl', 'px-5', 'md:px-10');
  });

  it('renders the element it is asked for', () => {
    render(<Container as="section">Section</Container>);

    expect(screen.getByText('Section').tagName).toBe('SECTION');
  });
});
