import { render, screen } from '@testing-library/react';

import { LiveSiteLink } from './live-site-link';

describe('LiveSiteLink', () => {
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

  it('opens in a new tab without handing the site a reference to this one', () => {
    render(<LiveSiteLink website="https://ncpsweb.com" />);

    const link = screen.getByRole('link');

    expect([link.getAttribute('target'), relOf(link)]).toEqual([
      '_blank',
      expect.arrayContaining(['noopener', 'noreferrer']),
    ]);
  });

  // Owner request (2026-11-10), while one pictured site is a staging site:
  // search engines are told not to follow the link or credit it.
  it('asks search engines not to follow it', () => {
    render(<LiveSiteLink website="https://ncpsweb.com" />);

    expect(relOf(screen.getByRole('link'))).toContain('nofollow');
  });

  it('marks the new tab with an arrow that is decoration to a screen reader', () => {
    render(<LiveSiteLink website="https://ncpsweb.com" />);

    expect(screen.getByRole('link').querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  // The link is a flex container for its arrow: the words stay one inline box
  // so the spaces around the screen-reader text survive.
  it('keeps its words in one box beside the arrow', () => {
    render(<LiveSiteLink website="https://ncpsweb.com" />);

    expect(screen.getByText('ncpsweb.com').textContent).toBe('Visit ncpsweb.com (opens in a new tab)');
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
