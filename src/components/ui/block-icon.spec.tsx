/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render } from '@testing-library/react';

import { ICON_NAMES } from '@/lib/fields/icon';

import { BlockIcon } from './block-icon';

describe('BlockIcon', () => {
  it.each(ICON_NAMES)('draws %s as decoration', (name) => {
    const { container } = render(<BlockIcon name={name} />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws the design stroke at the given size', () => {
    const { container } = render(<BlockIcon name="zap" size={22} />);

    expect(container.querySelector('svg')).toHaveAttribute('width', '22');
  });

  it('renders nothing without a name', () => {
    const { container } = render(<BlockIcon name={null} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('passes a class through', () => {
    const { container } = render(<BlockIcon name="map-pin" className="text-accent" />);

    expect(container.querySelector('svg')).toHaveClass('text-accent');
  });
});
