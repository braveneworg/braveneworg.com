import { usePathname } from 'next/navigation';

import { render, screen } from '@testing-library/react';

import { BrandLink } from './brand-link';

const renderBrand = (pathname: string): HTMLElement => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  render(<BrandLink />);

  return screen.getByRole('link', { name: 'Brave New Org home' });
};

// The glow sits on the box around the words, never on the link, so the logo
// mark stays clear of it.
const glowBox = (): HTMLElement | null => screen.getByText('Brave New Org').parentElement;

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

  // The name gives way before anything else wraps on a phone. The clipping
  // box is the words' own, inside the glow's box, so the glow is not cut off.
  it('truncates the name without clipping the glow', () => {
    renderBrand('/services');

    const name = screen.getByText('Brave New Org');

    expect([name.classList.contains('truncate'), glowBox()?.classList.contains('truncate')]).toEqual([true, false]);
  });

  // The home page is outside the nav, so the nav shows no glow there; the
  // name takes its place and the rings rest centred behind the words.
  it('rests the ring glow behind the words on the home page', () => {
    renderBrand('/');

    expect(glowBox()).toHaveClass('before:nav-glow', 'before:opacity-100');
  });

  it('keeps the glow off the logo mark', () => {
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
  // on any part of the link, and lights the words alone.
  it('hides the glow at rest on every other page', () => {
    renderBrand('/services');

    expect(glowBox()).toHaveClass('before:opacity-0');
  });

  it('lights the words under the pointer and under focus on every other page', () => {
    const link = renderBrand('/services');

    expect([link.classList.contains('group'), glowBox()?.className]).toEqual([
      true,
      expect.stringContaining('group-hover:before:opacity-100'),
    ]);
  });

  it('lights the words for the keyboard as it does for the pointer', () => {
    renderBrand('/services');

    expect(glowBox()).toHaveClass('group-focus-visible:before:opacity-100');
  });

  it('fades the glow in and out as the nav does', () => {
    renderBrand('/services');

    expect(glowBox()).toHaveClass('before:transition-opacity', 'before:duration-300');
  });

  // The glow is a pseudo-element on a positioned box that paints under the
  // words, drawn by the same utility as the nav's so the two match.
  it('draws the rings with the nav glow utility, under the words', () => {
    renderBrand('/');

    expect(glowBox()).toHaveClass('relative', 'isolate', 'before:absolute', 'before:-z-10');
  });
});
