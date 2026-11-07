import { render, screen } from '@testing-library/react';

import { SkipLink } from './skip-link';

describe('SkipLink', () => {
  it('jumps to the main content', () => {
    render(<SkipLink />);

    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main-content');
  });

  it('stays hidden until it receives focus', () => {
    render(<SkipLink />);

    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveClass('sr-only', 'focus:not-sr-only');
  });
});
