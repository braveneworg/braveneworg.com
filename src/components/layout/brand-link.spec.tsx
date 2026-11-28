/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { usePathname } from 'next/navigation';

import { render, screen } from '@testing-library/react';

import { BrandLink } from './brand-link';

const renderBrand = (pathname: string, homeInNav = false): HTMLElement => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  render(<BrandLink homeInNav={homeInNav} />);

  return screen.getByRole('link', { name: 'Brave New Org home' });
};

// The glow sits on the box around the mark, never on the link or the words.
const mark = (): HTMLImageElement | null =>
  screen.getByRole('link', { name: 'Brave New Org home' }).querySelector('img');
const glowBox = (): HTMLElement | null => mark()?.parentElement ?? null;

describe('BrandLink', () => {
  it('links the logo home', () => {
    expect(renderBrand('/services')).toHaveAttribute('href', '/');
  });

  // The mark is a vector with its own round ink ground and border ring, so
  // the link adds no clipping or border of its own. Next serves an `.svg`
  // src as-is, outside the image optimiser.
  it('draws the vector logo', () => {
    expect(renderBrand('/services').querySelector('img')).toHaveAttribute('src', '/imgs/bno.svg');
  });

  it('adds no ring or clipping of its own around the mark', () => {
    expect(renderBrand('/services').querySelector('img')).not.toHaveClass('rounded-full', 'border', 'border-white');
  });

  // 48px on a phone and 60px from md, so the shield's letters read; the
  // negative margins keep the row, and so the header, at its board height.
  it('draws the mark at 48px on a phone and 60px from md', () => {
    expect(renderBrand('/services').querySelector('img')).toHaveClass('size-12', 'md:size-15');
  });

  it('keeps the header at its height by pulling the mark into the row', () => {
    renderBrand('/services');

    expect(glowBox()).toHaveClass('-my-0.5', 'md:-my-2.5');
  });

  // The name gives way before anything else wraps on a phone.
  it('truncates the name', () => {
    renderBrand('/services');

    expect(screen.getByText('Brave New Org')).toHaveClass('truncate');
  });

  // Below md the nav is behind the menu button, so nothing in the header says
  // "home" but the mark: the rings rest centred behind it.
  it('rests the ring glow behind the mark on the home page', () => {
    renderBrand('/');

    expect(glowBox()).toHaveClass('before:nav-glow', 'before:opacity-100');
  });

  // The nav's items are the owner's to edit. While none of them is a Home
  // link, the home page is outside the nav and the mark is all that says so.
  it('rests lit at every width on the home page while the nav has no Home link', () => {
    renderBrand('/');

    expect(glowBox()).not.toHaveClass('md:before:opacity-0');
  });

  // With a Home link in the nav, the nav is on show from md up and that link
  // holds the glow; two glows side by side would say the same thing twice.
  it('leaves the resting glow to the nav from md up when the nav has a Home link', () => {
    renderBrand('/', true);

    expect(glowBox()).toHaveClass('before:opacity-100', 'md:before:opacity-0');
  });

  it('still lights the mark under the pointer and under focus on the home page', () => {
    renderBrand('/', true);

    expect(glowBox()).toHaveClass('group-hover:before:opacity-100', 'group-focus-visible:before:opacity-100');
  });

  it('leaves the resting glow to the nav on that first paint too', () => {
    renderBrand('/index', true);

    expect(glowBox()).toHaveClass('md:before:opacity-0');
  });

  // The same distance on every side of a round mark keeps the rings concentric with it.
  it('centres the rings on the mark', () => {
    renderBrand('/');

    expect(glowBox()).toHaveClass('before:-inset-6');
  });

  it('keeps the glow off the words', () => {
    renderBrand('/');

    expect(screen.getByText('Brave New Org').parentElement).not.toHaveClass('before:nav-glow');
  });

  it('keeps the glow off the link itself', () => {
    expect(renderBrand('/')).not.toHaveClass('before:nav-glow');
  });

  it('names the home page as the current page for assistive technology', () => {
    expect(renderBrand('/')).toHaveAttribute('aria-current', 'page');
  });

  // Production renders the home page with the pathname spelled `/index` on
  // the server and at hydration; the glow must already rest behind the words
  // on that first paint, not wait for a client navigation.
  it('rests the glow behind the words on the first paint of the home page', () => {
    renderBrand('/index');

    expect(glowBox()).toHaveClass('before:opacity-100');
  });

  it('names the home page as current on that first paint', () => {
    expect(renderBrand('/index')).toHaveAttribute('aria-current', 'page');
  });

  it('names no current page elsewhere', () => {
    expect(renderBrand('/work')).not.toHaveAttribute('aria-current');
  });

  // Everywhere else the glow waits for the pointer, or for keyboard focus,
  // on any part of the link, and lights the mark alone.
  it('hides the glow at rest on every other page', () => {
    renderBrand('/services');

    expect(glowBox()).toHaveClass('before:opacity-0');
  });

  it('lights the mark under the pointer and under focus on every other page', () => {
    const link = renderBrand('/services');

    expect([link.classList.contains('group'), glowBox()?.className]).toEqual([
      true,
      expect.stringContaining('group-hover:before:opacity-100'),
    ]);
  });

  it('lights the mark for the keyboard as it does for the pointer', () => {
    renderBrand('/services');

    expect(glowBox()).toHaveClass('group-focus-visible:before:opacity-100');
  });

  it('fades the glow in and out as the nav does', () => {
    renderBrand('/services');

    expect(glowBox()).toHaveClass('before:transition-opacity', 'before:duration-300');
  });

  // The glow is a pseudo-element on a positioned box that paints under the
  // mark, drawn by the same utility as the nav's so the two match.
  it('draws the rings with the nav glow utility, under the mark', () => {
    renderBrand('/');

    expect(glowBox()).toHaveClass('relative', 'isolate', 'before:absolute', 'before:-z-10');
  });
});
