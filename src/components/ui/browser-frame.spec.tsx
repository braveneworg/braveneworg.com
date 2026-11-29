/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { BrowserFrame } from './browser-frame';

const IMAGE = {
  id: 'm1',
  alt: 'The ncpsweb.com home page on a desktop',
  url: '/api/media/file/ncpsweb-desktop.webp',
  width: 1440,
  height: 900,
  createdAt: '',
  updatedAt: '',
};

const SIZES = '(min-width: 768px) 520px, 100vw';

describe('BrowserFrame', () => {
  it('shows the screenshot in a desktop-shaped slot', () => {
    render(<BrowserFrame image={IMAGE} sizes={SIZES} />);

    expect(screen.getByRole('img', { name: 'The ncpsweb.com home page on a desktop' }).parentElement).toHaveClass(
      'aspect-[16/10]'
    );
  });

  // A shorter slot crops the screenshot from the bottom, never the site's header.
  it('keeps the top of the screenshot when the slot crops it', () => {
    render(<BrowserFrame image={IMAGE} sizes={SIZES} />);

    expect(screen.getByRole('img')).toHaveClass('object-cover', 'object-top');
  });

  it('tells the browser how wide the caller draws it', () => {
    render(<BrowserFrame image={IMAGE} sizes={SIZES} />);

    expect(screen.getByRole('img')).toHaveAttribute('sizes', SIZES);
  });

  // The window bar is drawn, not content: three dots and nothing to read.
  it('draws a window bar a screen reader never hears', () => {
    const { container } = render(<BrowserFrame image={IMAGE} sizes={SIZES} />);

    const bar = container.querySelector('[aria-hidden="true"]');

    expect([bar?.children.length, bar?.textContent]).toEqual([3, '']);
  });

  it('lifts the window off the page with the lifted shadow of the design', () => {
    const { container } = render(<BrowserFrame image={IMAGE} sizes={SIZES} />);

    expect(container.firstElementChild).toHaveClass('shadow-lift', 'border-line', 'overflow-hidden');
  });

  it('loads the screenshot lazily unless told it is above the fold', () => {
    render(<BrowserFrame image={IMAGE} sizes={SIZES} />);

    const img = screen.getByRole('img');

    expect([img.getAttribute('loading'), img.getAttribute('fetchpriority')]).toEqual(['lazy', 'auto']);
  });

  it('loads a screenshot above the fold eagerly and first', () => {
    render(<BrowserFrame image={IMAGE} sizes={SIZES} priority />);

    const img = screen.getByRole('img');

    expect([img.getAttribute('loading'), img.getAttribute('fetchpriority')]).toEqual(['eager', 'high']);
  });

  it('holds the place with the placeholder until the screenshot arrives', () => {
    render(<BrowserFrame placeholder="Desktop screenshot" sizes={SIZES} />);

    expect(screen.getByText('Desktop screenshot')).toHaveClass('aspect-[16/10]');
  });

  // An id alone is an unpopulated relation: there is nothing to draw.
  it('holds the place when the screenshot is an id alone', () => {
    render(<BrowserFrame image="media-id" placeholder="Desktop screenshot" sizes={SIZES} />);

    expect(screen.getByText('Desktop screenshot')).toBeInTheDocument();
  });

  it('renders nothing with neither an image nor a placeholder', () => {
    const { container } = render(<BrowserFrame image="media-id" sizes={SIZES} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('merges a caller class', () => {
    const { container } = render(<BrowserFrame placeholder="Desktop screenshot" sizes={SIZES} className="w-24" />);

    expect(container.firstElementChild).toHaveClass('w-24');
  });
});
