import { render, screen } from '@testing-library/react';

import { bold, heading, link, paragraph, paragraphs, richText } from '@/seed/lexical';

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

describe('RichText with the article nodes the seed writes', () => {
  const article = richText(
    heading('h2', '1. It takes more than three seconds to load'),
    paragraph(bold('Check:'), ' turn off wifi, open your site on your phone, and count.'),
    paragraph(link('Request a website audit', '/audit'))
  );

  it('renders a heading node as the heading element it names', () => {
    render(<RichText data={article} />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('1. It takes more than three seconds to load');
  });

  it('renders bold text as strong', () => {
    render(<RichText data={article} />);

    expect(screen.getByText('Check:').tagName).toBe('STRONG');
  });

  it('renders a custom link as a same-tab anchor to its URL', () => {
    render(<RichText data={article} />);

    const anchor = screen.getByRole('link', { name: 'Request a website audit' });

    expect({ href: anchor.getAttribute('href'), target: anchor.getAttribute('target') }).toEqual({
      href: '/audit',
      target: null,
    });
  });
});
