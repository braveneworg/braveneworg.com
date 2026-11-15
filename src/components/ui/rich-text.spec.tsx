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

// Owner rule (2026-11-15): a heading that is a link is blue, underlined only under the pointer, and ends in an arrow.
describe('RichText with a link in a heading', () => {
  const linked = link('See every package', '/services');

  /** A heading the editor has made a link: the link is all it holds. */
  const linkedHeading = richText({ ...heading('h2', ''), children: [linked] } as never);

  /** A heading with a link among its words. */
  const headingWithLink = richText({
    ...heading('h3', ''),
    children: [linked, ...heading('h3', ' before you choose').children],
  } as never);

  it('keeps the heading element and its words', () => {
    render(<RichText data={linkedHeading} />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/^See every package$/);
  });

  it('keeps the link to its URL', () => {
    render(<RichText data={linkedHeading} />);

    expect(screen.getByRole('link', { name: 'See every package' })).toHaveAttribute('href', '/services');
  });

  it('draws a heading that is a link without an underline until the pointer is on it', () => {
    render(<RichText data={linkedHeading} />);

    expect(screen.getByRole('link')).toHaveClass('text-accent', 'hover:underline');
  });

  it('closes a heading that is a link with an arrow, hidden from a screen reader', () => {
    render(<RichText data={linkedHeading} />);

    expect(screen.getByRole('link').querySelector('svg.lucide-arrow-right')).toHaveAttribute('aria-hidden', 'true');
  });

  // The heading is not the link, so nothing says the heading goes somewhere.
  it('leaves the arrow off a link that is only part of a heading', () => {
    render(<RichText data={headingWithLink} />);

    expect(screen.getByRole('heading', { level: 3 }).querySelector('svg')).toBeNull();
  });

  it('leaves the arrow off a link in a paragraph', () => {
    render(<RichText data={richText(paragraph(linked))} />);

    expect(screen.getByRole('link').querySelector('svg')).toBeNull();
  });

  // Links in running text stay underlined; one in a heading, whole or part, is underlined only under the pointer.
  it('underlines a link in any heading only under the pointer', () => {
    const { container } = render(<RichText data={headingWithLink} />);

    expect(container.firstElementChild).toHaveClass(
      '[&_:is(h1,h2,h3,h4,h5,h6)_a]:no-underline',
      '[&_:is(h1,h2,h3,h4,h5,h6)_a:hover]:underline'
    );
  });
});
