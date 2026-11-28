/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { ImagePlaceholder } from './image-placeholder';

describe('ImagePlaceholder', () => {
  it('says which image is still to come', () => {
    const { container } = render(<ImagePlaceholder label="Headshot" />);

    expect(container).toHaveTextContent('Headshot (image coming soon)');
  });

  it('keeps the slot the shape of the final image so nothing shifts', () => {
    const { container } = render(<ImagePlaceholder label="Screenshot" aspect="video" />);

    expect(container.firstElementChild).toHaveClass('aspect-video');
  });

  it('holds a phone screenshot at a phone shape', () => {
    const { container } = render(<ImagePlaceholder label="Phone screenshot" aspect="phone" />);

    expect(container.firstElementChild).toHaveClass('aspect-[5/9]');
  });

  it('holds a desktop screenshot at a desktop shape', () => {
    const { container } = render(<ImagePlaceholder label="Desktop screenshot" aspect="desktop" />);

    expect(container.firstElementChild).toHaveClass('aspect-[16/10]');
  });

  it('is drawn as the dashed slot of the design', () => {
    const { container } = render(<ImagePlaceholder label="Screenshot" />);

    expect(container.firstElementChild).toHaveClass('border-2', 'border-dashed', 'border-line-dashed');
  });

  it('is not an image, so nothing pretends one is there', () => {
    render(<ImagePlaceholder label="Screenshot" />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
