/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { TownsServed } from './towns-served';
import { townsServedExample } from './towns-served.example';

describe('TownsServed', () => {
  it('links every town page', () => {
    render(<TownsServed {...townsServedExample} />);

    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/web-design/wake-forest',
      '/web-design/raleigh',
      '/web-design/durham',
      '/web-design/cary',
      '/web-design/apex',
      '/web-design/chapel-hill',
    ]);
  });

  it('labels the section by its heading', () => {
    render(<TownsServed {...townsServedExample} />);

    expect(screen.getByRole('region', { name: 'Towns we serve' })).toBeInTheDocument();
  });

  it('draws each town as a tint chip', () => {
    render(<TownsServed {...townsServedExample} />);

    expect(screen.getAllByRole('link')[0]).toHaveClass('bg-tint', 'rounded-md');
  });

  it('pins each chip', () => {
    render(<TownsServed {...townsServedExample} />);

    expect(
      screen.getAllByRole('link').every((link) => link.querySelector('svg')?.getAttribute('aria-hidden') === 'true')
    ).toBe(true);
  });

  // 3e · 2: the pins are the darker orange; the chip is still a link and lights in the accent.
  it('draws each pin in the darker orange', () => {
    render(<TownsServed {...townsServedExample} />);

    expect(
      screen.getAllByRole('link').every((link) => link.querySelector('svg')?.classList.contains('text-orange-deep'))
    ).toBe(true);
  });

  it('shows the intro when there is one', () => {
    render(<TownsServed {...townsServedExample} intro="Across the Triangle." />);

    expect(screen.getByText('Across the Triangle.')).toBeInTheDocument();
  });
});
