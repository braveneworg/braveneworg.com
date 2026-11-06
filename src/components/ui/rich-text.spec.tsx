import { render, screen } from '@testing-library/react';

import { paragraphs } from '@/seed/lexical';

import { RichText } from './rich-text';

describe('RichText', () => {
  it('renders Lexical paragraphs as HTML paragraphs', () => {
    render(<RichText data={paragraphs('First paragraph.', 'Second paragraph.')} />);

    expect(screen.getAllByText(/paragraph\./).map((node) => node.tagName)).toEqual(['P', 'P']);
  });

  it('wraps the content in a readable measure', () => {
    const { container } = render(<RichText data={paragraphs('Text.')} />);

    expect(container.firstElementChild).toHaveClass('max-w-prose');
  });
});
