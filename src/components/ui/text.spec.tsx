import { render, screen } from '@testing-library/react';

import { Text } from './text';

describe('Text', () => {
  it('renders a paragraph by default', () => {
    render(<Text>Body copy</Text>);

    expect(screen.getByText('Body copy').tagName).toBe('P');
  });

  it('renders a span when asked', () => {
    render(<Text as="span">Inline</Text>);

    expect(screen.getByText('Inline').tagName).toBe('SPAN');
  });

  it.each([
    ['lead', 'text-lg'],
    ['body', 'text-base'],
    ['small', 'text-sm'],
  ] as const)('sizes the %s variant', (size, className) => {
    render(<Text size={size}>Sized</Text>);

    expect(screen.getByText('Sized')).toHaveClass(className);
  });

  it('mutes secondary copy', () => {
    render(<Text tone="muted">Secondary</Text>);

    expect(screen.getByText('Secondary')).toHaveClass('text-muted');
  });
});
