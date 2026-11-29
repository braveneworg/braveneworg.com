/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { PhoneFrame } from './phone-frame';

const IMAGE = {
  id: 'm1',
  alt: 'NCPS on a phone',
  url: '/api/media/file/ncps.png',
  width: 390,
  height: 780,
  createdAt: '',
  updatedAt: '',
};

describe('PhoneFrame', () => {
  it('shows the screenshot in a phone-shaped frame', () => {
    render(<PhoneFrame image={IMAGE} placeholder="Phone screenshot" />);

    expect(screen.getByRole('img', { name: 'NCPS on a phone' }).parentElement).toHaveClass(
      'aspect-[1/2]',
      'rounded-[36px]'
    );
  });

  // The frame sits beside the h1, above the fold: the screenshot is fetched
  // eagerly and first, never lazily on scroll.
  it('loads the screenshot eagerly, ahead of everything else', () => {
    render(<PhoneFrame image={IMAGE} />);

    const img = screen.getByRole('img', { name: 'NCPS on a phone' });

    expect([img.getAttribute('loading'), img.getAttribute('fetchpriority')]).toEqual(['eager', 'high']);
  });

  it('tells the browser the frame is 280px wide', () => {
    render(<PhoneFrame image={IMAGE} />);

    expect(screen.getByRole('img', { name: 'NCPS on a phone' })).toHaveAttribute('sizes', '280px');
  });

  // An eager image is fetched even where its column is hidden. Told it is a
  // pixel wide there, the browser takes the smallest file the optimiser has.
  it('takes the width it is told where the frame is not always shown', () => {
    render(<PhoneFrame image={IMAGE} sizes="(min-width: 768px) 280px, 1px" />);

    expect(screen.getByRole('img', { name: 'NCPS on a phone' })).toHaveAttribute(
      'sizes',
      '(min-width: 768px) 280px, 1px'
    );
  });

  // A narrower slot crops the screenshot from the bottom, never the site's header.
  it('keeps the top of the screenshot when the slot crops it', () => {
    render(<PhoneFrame image={IMAGE} />);

    expect(screen.getByRole('img', { name: 'NCPS on a phone' })).toHaveClass('object-cover', 'object-top');
  });

  it('holds the place with the placeholder until the screenshot arrives', () => {
    render(<PhoneFrame placeholder="Phone screenshot" />);

    expect(screen.getByText('Phone screenshot')).toHaveClass('aspect-[1/2]', 'border-dashed');
  });

  it('renders nothing with neither an image nor a placeholder', () => {
    const { container } = render(<PhoneFrame image="media-id" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('merges a caller class', () => {
    render(<PhoneFrame placeholder="Phone screenshot" className="w-24" />);

    expect(screen.getByText('Phone screenshot')).toHaveClass('w-24');
  });
});
