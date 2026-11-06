import { render, screen } from '@testing-library/react';

import type { Media } from '@/payload-types';

import { MediaImage } from './media-image';

const MEDIA: Media = {
  id: 'm1',
  alt: 'The NCPS home page on a phone',
  url: '/api/media/file/ncps.png',
  width: 1200,
  height: 800,
  createdAt: '',
  updatedAt: '',
};

describe('MediaImage', () => {
  it('renders the upload with its alt text', () => {
    render(<MediaImage media={MEDIA} sizes="100vw" />);

    expect(screen.getByRole('img', { name: 'The NCPS home page on a phone' })).toHaveAttribute('sizes', '100vw');
  });

  it('reserves the upload’s own dimensions', () => {
    render(<MediaImage media={MEDIA} sizes="100vw" />);

    expect(screen.getByRole('img')).toHaveAttribute('width', '1200');
  });

  it('renders nothing for an upload with no file', () => {
    const { container } = render(<MediaImage media={{ ...MEDIA, url: null }} sizes="100vw" />);

    expect(container).toBeEmptyDOMElement();
  });
});
