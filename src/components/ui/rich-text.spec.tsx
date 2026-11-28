/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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

// Owner rule (2026-11-21): an outside link opens in a new tab and ends in the up-right arrow. The editor's
// "Open in new tab" box is gone, and what it stored is ignored: the address alone decides.
describe('RichText with an outside link', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
  });

  const WEBAIM = 'https://webaim.org/projects/million/';

  /** A link as the editor stored it while it still had the box. */
  const stored = (label: string, url: string, newTab: boolean): object => ({
    ...link(label, url),
    fields: { linkType: 'custom', url, newTab },
  });

  const inParagraph = (node: object): ReturnType<typeof richText> => richText(paragraph(node as never));

  /** What a link shows of where it opens: its target, its `rel`, how many up-right arrows. */
  const opening = (anchor: HTMLElement): (string | number | null)[] => [
    anchor.getAttribute('target'),
    anchor.getAttribute('rel'),
    anchor.querySelectorAll('svg.lucide-arrow-up-right').length,
  ];

  it('opens it in a new tab, closed by the arrow', () => {
    render(<RichText data={inParagraph(link('the WebAIM Million', WEBAIM))} />);

    expect(opening(screen.getByRole('link'))).toEqual(['_blank', 'noopener', 1]);
  });

  it('opens it in a new tab though the editor stored "same tab"', () => {
    render(<RichText data={inParagraph(stored('the WebAIM Million', WEBAIM, false))} />);

    expect(opening(screen.getByRole('link'))).toEqual(['_blank', 'noopener', 1]);
  });

  it('tells a screen reader it opens in a new tab', () => {
    render(<RichText data={inParagraph(link('the WebAIM Million', WEBAIM))} />);

    expect(screen.getByRole('link', { name: 'the WebAIM Million (opens in a new tab)' })).toBeInTheDocument();
  });

  it.each(['/audit', 'https://braveneworg.com/audit', 'mailto:web@example.com'])(
    'keeps %j in this tab though the editor stored "new tab"',
    (url) => {
      render(<RichText data={inParagraph(stored('Request a website audit', url, true))} />);

      expect(opening(screen.getByRole('link', { name: 'Request a website audit' }))).toEqual([null, null, 0]);
    }
  );

  // An address typed or pasted into the text becomes a link of its own kind, with the same fields.
  it('treats an address the editor linked by itself the same way', () => {
    render(<RichText data={inParagraph({ ...link('webaim.org', WEBAIM), type: 'autolink' })} />);

    expect(opening(screen.getByRole('link'))).toEqual(['_blank', 'noopener', 1]);
  });

  it('keeps an address the editor linked by itself in this tab when it names this site', () => {
    render(
      <RichText data={inParagraph({ ...link('braveneworg.com', 'https://www.braveneworg.com'), type: 'autolink' })} />
    );

    expect(opening(screen.getByRole('link', { name: 'braveneworg.com' }))).toEqual([null, null, 0]);
  });

  describe('in a heading', () => {
    const outside = link('The WebAIM Million', WEBAIM);
    const linkedHeading = richText({ ...heading('h2', ''), children: [outside] } as never);
    const headingWithLink = richText({
      ...heading('h3', ''),
      children: [...heading('h3', 'Read ').children, outside],
    } as never);

    // The up-right arrow takes the right arrow's place: no link shows two.
    it('closes a heading that is the link with the up-right arrow alone', () => {
      render(<RichText data={linkedHeading} />);

      expect(
        [...screen.getByRole('link').querySelectorAll('svg')].map((icon) =>
          icon.classList.contains('lucide-arrow-up-right')
        )
      ).toEqual([true]);
    });

    it('draws that heading as a heading link, with the arrow at a heading’s size', () => {
      render(<RichText data={linkedHeading} />);

      const anchor = screen.getByRole('link');

      expect([
        anchor.classList.contains('text-accent'),
        anchor.querySelector('svg.lucide-arrow-up-right')?.classList.contains('size-[0.8em]'),
      ]).toEqual([true, true]);
    });

    it('opens it in a new tab', () => {
      render(<RichText data={linkedHeading} />);

      expect(opening(screen.getByRole('link'))).toEqual(['_blank', 'noopener', 1]);
    });

    // An outside link carries its arrow wherever it stands, among a heading's other words too.
    it('keeps the arrow on an outside link that is only part of a heading', () => {
      render(<RichText data={headingWithLink} />);

      expect(opening(screen.getByRole('link'))).toEqual(['_blank', 'noopener', 1]);
    });
  });
});

// A link to one of the site's own documents has no address of its own to read; it stays what it was.
describe('RichText with a link to a document', () => {
  const toDocument = {
    ...link('Our services', ''),
    fields: { linkType: 'internal', doc: { relationTo: 'pages', value: 'abc123' }, newTab: true },
  };

  it('stays in this tab, with no arrow', () => {
    render(<RichText data={richText(paragraph(toDocument as never))} />);

    const anchor = screen.getByRole('link', { name: 'Our services' });

    expect([anchor.getAttribute('target'), anchor.querySelector('svg')]).toEqual([null, null]);
  });
});
