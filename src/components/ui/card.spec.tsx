/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { Card } from './card';

describe('Card', () => {
  it('renders a bordered article by default', () => {
    render(<Card>Package</Card>);

    const card = screen.getByRole('article');

    expect([card.textContent, card.className.includes('border-line')]).toEqual(['Package', true]);
  });

  it('renders as a list item inside a list', () => {
    render(
      <ul>
        <Card as="li">Town</Card>
      </ul>
    );

    expect(screen.getByRole('listitem')).toHaveTextContent('Town');
  });
});
