/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { hasLiveSiteLink, LiveSiteLink } from './live-site-link';

describe('LiveSiteLink', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
  });

  it('links the site a phone screenshot pictures', () => {
    render(<LiveSiteLink website="https://ncpsweb.com" />);

    expect(screen.getByRole('link')).toHaveAttribute('href', 'https://ncpsweb.com');
  });

  it('shows the bare address as its text', () => {
    render(<LiveSiteLink website="https://ncpsweb.com/services?ref=1" />);

    expect(screen.getByText('ncpsweb.com')).toBeInTheDocument();
  });

  it('drops a leading www. from the address it shows', () => {
    render(<LiveSiteLink website="https://www.fakefourrecords.com" />);

    expect(screen.getByText('fakefourrecords.com')).toBeInTheDocument();
  });

  // The visible text is a caption; a screen reader hears a sentence that says
  // where the link goes and that it leaves the page open.
  it('tells a screen reader it visits the site in a new tab', () => {
    render(<LiveSiteLink website="https://ncpsweb.com" />);

    expect(screen.getByRole('link', { name: 'Visit ncpsweb.com (opens in a new tab)' })).toBeInTheDocument();
  });

  const relOf = (link: HTMLElement): string[] => link.getAttribute('rel')?.split(' ') ?? [];

  // Owner decision (2026-11-21): `noopener` on every outside link, and the referrer is sent.
  it('opens in a new tab and hands the site no way back to this one', () => {
    render(<LiveSiteLink website="https://ncpsweb.com" />);

    const link = screen.getByRole('link');

    expect([link.getAttribute('target'), relOf(link)]).toEqual(['_blank', ['noopener', 'nofollow']]);
  });

  // Owner request (2026-11-10), while one pictured site is a staging site:
  // search engines are told not to follow the link or credit it.
  it('asks search engines not to follow it', () => {
    render(<LiveSiteLink website="https://ncpsweb.com" />);

    expect(relOf(screen.getByRole('link'))).toContain('nofollow');
  });

  it('marks the new tab with the up-right arrow, which is decoration to a screen reader', () => {
    render(<LiveSiteLink website="https://ncpsweb.com" />);

    expect(screen.getByRole('link').querySelector('svg.lucide-arrow-up-right')).toHaveAttribute('aria-hidden', 'true');
  });

  // The arrow keeps the 16px it had before the bubble came: it stands beside a caption, not inside a sentence.
  it('keeps its arrow at the caption’s size', () => {
    render(<LiveSiteLink website="https://ncpsweb.com" />);

    expect(screen.getByRole('link').querySelector('svg')).toHaveClass('size-4');
  });

  it('says "Opens in a new tab" in a bubble over the arrow', () => {
    render(<LiveSiteLink website="https://ncpsweb.com" />);

    expect(screen.getByRole('link').querySelector('.outside-tip')).toHaveAttribute('data-tip', 'Opens in a new tab');
  });

  // The link is a flex container for its arrow: the words it shows and the
  // words it only speaks stay one inline box, so the space between them survives.
  it('keeps its words in one box beside the arrow', () => {
    render(<LiveSiteLink website="https://ncpsweb.com" />);

    expect(screen.getByText('ncpsweb.com').textContent).toBe('Visit ncpsweb.com');
  });

  it('reads as one sentence, with nothing said twice', () => {
    render(<LiveSiteLink website="https://ncpsweb.com" />);

    expect(screen.getByRole('link').textContent).toBe('Visit ncpsweb.com (opens in a new tab)');
  });

  it('takes the colours of the band it stands on', () => {
    render(<LiveSiteLink website="https://ncpsweb.com" className="text-white" />);

    expect(screen.getByRole('link')).toHaveClass('text-white');
  });

  it.each(['', 'ncpsweb.com', 'http://ncpsweb.com', 'javascript:alert(1)'])(
    'renders nothing for %j, which is not a secure address',
    (website) => {
      const { container } = render(<LiveSiteLink website={website} />);

      expect(container).toBeEmptyDOMElement();
    }
  );

  it('renders nothing without an address', () => {
    const { container } = render(<LiveSiteLink website={null} />);

    expect(container).toBeEmptyDOMElement();
  });

  // A caller that makes room for the link asks first whether there will be one.
  it.each([
    ['https://ncpsweb.com', true],
    ['http://ncpsweb.com', false],
    ['ncpsweb.com', false],
    ['', false],
    [null, false],
    [undefined, false],
  ])('says whether %j is an address it draws a link for', (website, drawn) => {
    expect(hasLiveSiteLink(website)).toBe(drawn);
  });

  // Under a screenshot the address is a caption and needs no mark. On a line of its own a globe says what it is.
  it('leads with a globe only where the caller asks for one', () => {
    const { container, rerender } = render(<LiveSiteLink website="https://ncpsweb.com" />);
    const without = container.querySelectorAll('svg').length;

    rerender(<LiveSiteLink website="https://ncpsweb.com" globe />);

    expect([without, container.querySelectorAll('svg').length]).toEqual([1, 2]);
  });

  it('hides the globe from a screen reader, as it does the arrow', () => {
    const { container } = render(<LiveSiteLink website="https://ncpsweb.com" globe />);

    expect([...container.querySelectorAll('svg')].map((icon) => icon.getAttribute('aria-hidden'))).toEqual([
      'true',
      'true',
    ]);
  });
});
