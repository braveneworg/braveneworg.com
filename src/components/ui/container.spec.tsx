import { render, screen } from '@testing-library/react';

import { Container } from './container';

describe('Container', () => {
  it('centres its children at the site width', () => {
    render(<Container>Content</Container>);

    expect(screen.getByText('Content')).toHaveClass('mx-auto', 'max-w-6xl');
  });

  it('renders the element it is asked for', () => {
    render(<Container as="section">Section</Container>);

    expect(screen.getByText('Section').tagName).toBe('SECTION');
  });
});
