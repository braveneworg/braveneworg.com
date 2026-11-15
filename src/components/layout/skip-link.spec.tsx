import { render, screen } from '@testing-library/react';

import { Heading } from '@/components/ui/heading';

import { SkipLink } from './skip-link';

describe('SkipLink', () => {
  it("jumps to the page's h1", () => {
    render(<SkipLink />);

    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
  });

  it('lands on the h1 the Heading primitive renders', () => {
    render(
      <>
        <SkipLink />
        <Heading level={1}>Services</Heading>
      </>
    );
    const href = screen.getByRole('link', { name: 'Skip to content' }).getAttribute('href');

    expect(href).toBe(`#${screen.getByRole('heading', { level: 1 }).id}`);
  });

  it('stays hidden until it receives focus', () => {
    render(<SkipLink />);

    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveClass('sr-only', 'focus:not-sr-only');
  });
});
