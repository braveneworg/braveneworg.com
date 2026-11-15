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
    expect(renderHeadingLink().lastElementChild?.querySelector('svg.lucide-arrow-right')).not.toBeNull();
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
