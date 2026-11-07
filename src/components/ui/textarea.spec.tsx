import { render, screen } from '@testing-library/react';

import { Textarea } from './textarea';

describe('Textarea', () => {
  it('renders a multi-line text box', () => {
    render(<Textarea aria-label="What's bothering you?" name="message" />);

    expect(screen.getByRole('textbox', { name: "What's bothering you?" }).tagName).toBe('TEXTAREA');
  });

  it('starts at a comfortable height', () => {
    render(<Textarea aria-label="Message" />);

    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveClass('min-h-32');
  });
});
