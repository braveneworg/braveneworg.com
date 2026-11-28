/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { Heading } from './heading';
import { HeadingLink } from './heading-link';

const renderHeadingLink = (): HTMLElement => {
  render(
    <Heading level={3} size="sm">
      <HeadingLink href="/services/launch-site">Launch Site</HeadingLink>
    </Heading>
  );

  return screen.getByRole('link');
};

describe('HeadingLink', () => {
  it('links the heading to the page it names', () => {
    expect(renderHeadingLink()).toHaveAttribute('href', '/services/launch-site');
  });

  // The arrow is drawn, never read: the link is named by the heading's words alone.
  it('is named by its words alone', () => {
    renderHeadingLink();

    expect(screen.getByRole('link', { name: 'Launch Site' })).toBeInTheDocument();
  });

  it('leaves the heading reading as its words', () => {
    renderHeadingLink();

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(/^Launch Site$/);
  });

  // Owner rule (2026-11-15): a heading that is a link is blue, and underlined only under the pointer.
  it('is blue', () => {
    expect(renderHeadingLink()).toHaveClass('text-accent');
  });

  it('is not underlined at rest', () => {
    expect(renderHeadingLink()).not.toHaveClass('underline');
  });

  it('is underlined under the pointer', () => {
    expect(renderHeadingLink()).toHaveClass('hover:underline');
  });

  it('shows keyboard focus with an outline', () => {
    expect(renderHeadingLink()).toHaveClass('focus-visible:outline-2', 'focus-visible:outline-accent');
  });

  it('ends with an arrow that says the heading goes somewhere', () => {
    expect(renderHeadingLink().lastElementChild?.querySelectorAll('svg.lucide-arrow-right')).toHaveLength(1);
  });

  it('hides the arrow from a screen reader', () => {
    expect(renderHeadingLink().querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  // A line may break before an icon. `word-joined` keeps the arrow on the line of the last word;
  // `e2e/heading-links.spec.ts` checks the rendered line.
  it('joins the arrow to the last word, so it never wraps alone', () => {
    expect(renderHeadingLink().lastElementChild).toHaveClass('word-joined');
  });

  it('keeps the joiner out of the heading text', () => {
    expect(renderHeadingLink().textContent).toBe('Launch Site');
  });

  // The arrow scales with whichever heading size carries it.
  it('sizes the arrow from the heading it stands in', () => {
    expect(renderHeadingLink().querySelector('svg')).toHaveClass('size-[0.8em]');
  });

  it('takes extra classes for the place it stands', () => {
    render(
      <HeadingLink href="/blog/a-post" className="transition-colors">
        A post
      </HeadingLink>
    );

    expect(screen.getByRole('link')).toHaveClass('transition-colors', 'text-accent');
  });
});

// Owner rule (2026-11-21): a heading that is an outside link ends in the up-right arrow in place of the right one.
describe('HeadingLink to an outside link', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
  });

  const renderOutside = (): HTMLElement => {
    render(
      <Heading level={3} size="sm">
        <HeadingLink href="https://webaim.org/projects/million/">The WebAIM Million</HeadingLink>
      </Heading>
    );

    return screen.getByRole('link');
  };

  it('opens in a new tab', () => {
    expect(renderOutside()).toHaveAttribute('target', '_blank');
  });

  it('ends in the up-right arrow', () => {
    expect(renderOutside().lastElementChild?.querySelectorAll('svg.lucide-arrow-up-right')).toHaveLength(1);
  });

  // No link ever shows two arrows.
  it('shows that arrow alone', () => {
    expect(renderOutside().querySelectorAll('svg')).toHaveLength(1);
  });

  it('sizes the arrow as it does the one it stands in for', () => {
    expect(renderOutside().querySelector('svg')).toHaveClass('size-[0.8em]', 'ml-[0.3em]', 'stroke-[2.5]');
  });

  it('tells a screen reader it opens in a new tab', () => {
    renderOutside();

    expect(screen.getByRole('link', { name: 'The WebAIM Million (opens in a new tab)' })).toBeInTheDocument();
  });

  it('is drawn like every heading link', () => {
    expect(renderOutside()).toHaveClass('text-accent', 'hover:underline');
  });

  it('keeps the arrow on the line of the last word', () => {
    expect(renderOutside().lastElementChild).toHaveClass('word-joined');
  });
});
