/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { pricingSeed } from '@/seed/pricing';

import { AddOns } from './add-ons';

describe('AddOns', () => {
  it('pairs each add-on with its price', () => {
    render(<AddOns addOns={pricingSeed.addOns} />);

    expect(screen.getAllByRole('definition').map((price) => price.textContent)).toEqual([
      '$750',
      '$1,200',
      '$2,500',
      'pass-through plus 15%',
      '$300 each',
    ]);
  });

  it('renders nothing when there are no add-ons', () => {
    const { container } = render(<AddOns addOns={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
