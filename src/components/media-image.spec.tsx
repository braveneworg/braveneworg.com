/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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

  // Next 16 deprecates `priority` (a preload hint) for the two attributes the
  // browser acts on, so an above-the-fold upload sets both itself.
  it('loads an above-the-fold upload eagerly and first', () => {
    render(<MediaImage media={MEDIA} sizes="100vw" priority />);

    const img = screen.getByRole('img');

    expect([img.getAttribute('loading'), img.getAttribute('fetchpriority')]).toEqual(['eager', 'high']);
  });

  // Next's development LCP check finds an image by the `src` it generated: see
  // `media-image.lcp-check.spec.tsx`. The browser loads from `srcset` either way.
  it('names an above-the-fold upload by its own URL', () => {
    render(<MediaImage media={MEDIA} sizes="100vw" priority />);

    expect(screen.getByRole('img')).toHaveAttribute('src', '/api/media/file/ncps.png');
  });

  it('still loads an above-the-fold upload through the optimiser', () => {
    render(<MediaImage media={MEDIA} sizes="100vw" priority />);

    expect(screen.getByRole('img')).toHaveAttribute(
      'srcset',
      expect.stringContaining('/_next/image?url=%2Fapi%2Fmedia%2Ffile%2Fncps.png&')
    );
  });

  // With `async` the browser may show a frame before the picture is decoded. On PageSpeed Insights' phone the
  // Work page's first screenshot had arrived and was still painted a frame after the page's first, behind
  // Next's own script, which then counted against the Largest Contentful Paint.
  it('decodes an above-the-fold upload with the frame that shows it', () => {
    render(<MediaImage media={MEDIA} sizes="100vw" priority />);

    expect(screen.getByRole('img')).toHaveAttribute('decoding', 'sync');
  });

  it('decodes any other upload off the frame', () => {
    render(<MediaImage media={MEDIA} sizes="100vw" />);

    expect(screen.getByRole('img')).toHaveAttribute('decoding', 'async');
  });

  it('loads any other upload lazily', () => {
    render(<MediaImage media={MEDIA} sizes="100vw" />);

    const img = screen.getByRole('img');

    expect([img.getAttribute('loading'), img.getAttribute('fetchpriority')]).toEqual(['lazy', 'auto']);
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

  // With Vercel Blob, uploads live on the store's CDN, which `next.config.ts`
  // allows as a remote host.
  it('passes an upload on the Blob store through as a remote URL', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');

    render(
      <MediaImage
        media={{ ...MEDIA, url: 'https://store1.public.blob.vercel-storage.com/media/abc/ncps.png' }}
        sizes="100vw"
      />
    );

    expect(screen.getByRole('img')).toHaveAttribute(
      'src',
      expect.stringContaining('url=https%3A%2F%2Fstore1.public.blob.vercel-storage.com%2Fmedia%2Fabc%2Fncps.png&')
    );
  });

  it('renders nothing for an upload with no file', () => {
    const { container } = render(<MediaImage media={{ ...MEDIA, url: null }} sizes="100vw" />);

    expect(container).toBeEmptyDOMElement();
  });
});
