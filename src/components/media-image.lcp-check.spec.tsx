/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import type { Media } from '@/payload-types';

import { MediaImage } from './media-image';

/**
 * In development `next/image` watches the page's Largest Contentful Paint and
 * warns when that image loads lazily. It keeps what it knows about each image
 * in module state, one record per generated `src`, and the observer is made
 * once, on the first render. So these tests have a file of their own, and each
 * uses an upload of its own.
 */
const upload = (filename: string): Media => ({
  id: filename,
  alt: filename,
  url: `/api/media/file/${filename}`,
  width: 560,
  height: 1120,
  createdAt: '',
  updatedAt: '',
});

interface LcpEntryList {
  getEntries: () => { element: Element }[];
}

type LcpCallback = (list: LcpEntryList) => void;

// Next makes one observer for the page: its callback is kept from whichever test renders first.
let reportLcp: LcpCallback | undefined;

class LcpObserver {
  observe = vi.fn();

  constructor(callback: LcpCallback) {
    reportLcp = callback;
  }
}

/** Tell Next's check that this image was the page's Largest Contentful Paint. */
const paintAsLcp = (element: Element): void => reportLcp?.({ getEntries: () => [{ element }] });

describe('MediaImage, under the development LCP check', () => {
  beforeEach(() => {
    vi.stubGlobal('PerformanceObserver', LcpObserver);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  // The control: the check is running here, and it does report a lazy image.
  it('is reported when it loads lazily and is the Largest Contentful Paint', () => {
    render(<MediaImage media={upload('lazy.webp')} sizes="280px" />);

    paintAsLcp(screen.getByRole('img', { name: 'lazy.webp' }));

    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Largest Contentful Paint'));
  });

  // The home page shows one screenshot twice: in the hero, above the fold, and
  // in the case study teaser far below it. The lazy copy must not get the eager
  // one reported.
  it('is not reported when it loads eagerly and the same upload follows it lazily', () => {
    const media = upload('twice.webp');

    render(
      <>
        <MediaImage media={{ ...media, alt: 'In the hero' }} sizes="280px" priority />
        <MediaImage media={{ ...media, alt: 'In the teaser' }} sizes="(min-width: 768px) 240px, 120px" />
      </>
    );

    paintAsLcp(screen.getByRole('img', { name: 'In the hero' }));

    expect(console.warn).not.toHaveBeenCalled();
  });
});
