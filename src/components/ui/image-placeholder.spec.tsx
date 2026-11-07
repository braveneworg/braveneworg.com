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

  it('is not an image, so nothing pretends one is there', () => {
    render(<ImagePlaceholder label="Screenshot" />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
