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
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('renders the upload with its alt text', () => {
    render(<MediaImage media={MEDIA} sizes="100vw" />);

    expect(screen.getByRole('img', { name: 'The NCPS home page on a phone' })).toHaveAttribute('sizes', '100vw');
  });

  it('reserves the upload’s own dimensions', () => {
    render(<MediaImage media={MEDIA} sizes="100vw" />);

    expect(screen.getByRole('img')).toHaveAttribute('width', '1200');
  });

  // Payload builds upload URLs from `serverURL`. Served by path, the
  // optimiser reads the file from this site itself instead of fetching its
  // own public URL over the network.
  it('serves an upload on this site by its path', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');

    render(<MediaImage media={{ ...MEDIA, url: 'https://braveneworg.test/api/media/file/ncps.png' }} sizes="100vw" />);

    expect(screen.getByRole('img')).toHaveAttribute(
      'src',
      expect.stringContaining('url=%2Fapi%2Fmedia%2Ffile%2Fncps.png&')
    );
  });

  it('renders nothing for an upload with no file', () => {
    const { container } = render(<MediaImage media={{ ...MEDIA, url: null }} sizes="100vw" />);

    expect(container).toBeEmptyDOMElement();
  });
});
