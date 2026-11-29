/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { fireEvent, render, screen } from '@testing-library/react';

import { AnyLink } from './any-link';

const OUTSIDE = 'https://www.linkedin.com/in/someone';

const relOf = (link: HTMLElement): string[] => link.getAttribute('rel')?.split(' ') ?? [];

/** The box that carries the arrow and, drawn by CSS from `data-tip`, the bubble. */
const markOf = (link: HTMLElement): Element | null => link.querySelector('[data-tip]');

describe('AnyLink', () => {
  // The component reads the site's address to tell an outside link from one to this site.
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('to an outside link', () => {
    const renderOutside = (): HTMLElement => {
      render(<AnyLink href={OUTSIDE}>LinkedIn</AnyLink>);

      return screen.getByRole('link');
    };

    it('links the address as it was entered', () => {
      expect(renderOutside()).toHaveAttribute('href', OUTSIDE);
    });

    it('opens in a new tab, so this site stays open behind it', () => {
      expect(renderOutside()).toHaveAttribute('target', '_blank');
    });

    // `noopener` keeps the other site's script off this tab. The referrer is left alone: the owner's decision.
    it('hands the other site no way back to this tab, and nothing more', () => {
      expect(renderOutside().getAttribute('rel')).toBe('noopener');
    });

    it('tells a screen reader it opens in a new tab, after the link’s own words', () => {
      renderOutside();

      expect(screen.getByRole('link', { name: 'LinkedIn (opens in a new tab)' })).toBeInTheDocument();
    });

    it('ends in the up-right arrow', () => {
      expect(renderOutside().lastElementChild?.querySelectorAll('svg.lucide-arrow-up-right')).toHaveLength(1);
    });

    it('shows one arrow and no more', () => {
      expect(renderOutside().querySelectorAll('svg')).toHaveLength(1);
    });

    // The arrow and the bubble are drawn, never read: the hidden words carry the message once.
    it('hides the arrow and its bubble from a screen reader', () => {
      expect(markOf(renderOutside())).toHaveAttribute('aria-hidden', 'true');
    });

    it('gives the bubble its words', () => {
      expect(markOf(renderOutside())).toHaveAttribute('data-tip', 'Opens in a new tab');
    });

    // `outside-tip` (globals.css) draws the bubble from `data-tip` under the pointer and on keyboard focus.
    it('draws the bubble from the box that holds the arrow', () => {
      expect(markOf(renderOutside())).toHaveClass('outside-tip');
    });

    // A line may break before an icon; `word-joined` keeps the arrow on the line of the last word.
    it('joins the arrow to the last word, so it never wraps alone', () => {
      expect(markOf(renderOutside())).toHaveClass('word-joined');
    });

    // The bubble is CSS content, so a copy of the page's text does not carry it.
    it('keeps the bubble out of the link’s text', () => {
      expect(renderOutside().textContent).toBe('LinkedIn (opens in a new tab)');
    });

    it('sizes the arrow from the text it stands in', () => {
      expect(renderOutside().querySelector('svg')).toHaveClass('size-[0.9em]');
    });

    it('takes another size for the arrow from the place it stands', () => {
      render(
        <AnyLink href={OUTSIDE} arrowClassName="size-4">
          LinkedIn
        </AnyLink>
      );

      const arrow = screen.getByRole('link').querySelector('svg');

      expect([arrow?.classList.contains('size-4'), arrow?.classList.contains('size-[0.9em]')]).toEqual([true, false]);
    });

    it('asks search engines not to follow it when the caller says so, beside its own `rel`', () => {
      render(
        <AnyLink href={OUTSIDE} nofollow>
          LinkedIn
        </AnyLink>
      );

      expect(relOf(screen.getByRole('link'))).toEqual(['noopener', 'nofollow']);
    });

    it('takes the classes of the place it stands', () => {
      render(
        <AnyLink href={OUTSIDE} className="text-ink underline">
          LinkedIn
        </AnyLink>
      );

      expect(screen.getByRole('link')).toHaveClass('text-ink', 'underline');
    });

    it('opens an insecure address on another site in a new tab too', () => {
      render(<AnyLink href="http://example.com">Example</AnyLink>);

      expect(screen.getByRole('link')).toHaveAttribute('target', '_blank');
    });
  });

  describe.each([
    ['a site path', '/services'],
    ['a full address that names this site', 'https://braveneworg.com/audit'],
    ['a phone number', 'tel:+19195550100'],
    ['an email address', 'mailto:web@example.com'],
    ['an in-page anchor', '#main'],
  ])('to %s', (_what, href) => {
    const renderInside = (): HTMLElement => {
      render(<AnyLink href={href}>Words</AnyLink>);

      return screen.getByRole('link');
    };

    it('links the address', () => {
      expect(renderInside()).toHaveAttribute('href', href);
    });

    it('stays in this tab', () => {
      expect(renderInside()).not.toHaveAttribute('target');
    });

    it('carries no arrow', () => {
      expect(renderInside().querySelector('svg')).toBeNull();
    });

    it('is named by its words alone', () => {
      renderInside();

      expect(screen.getByRole('link', { name: 'Words' })).toBeInTheDocument();
    });

    it('states no `rel` of its own', () => {
      expect(renderInside()).not.toHaveAttribute('rel');
    });
  });

  it('asks the same of a link to this site, which has no `rel` of its own', () => {
    render(
      <AnyLink href="/services" nofollow>
        Services
      </AnyLink>
    );

    expect(screen.getByRole('link').getAttribute('rel')).toBe('nofollow');
  });

  it.each([
    ['a site path', '/work'],
    ['an outside link', OUTSIDE],
    ['a phone number', 'tel:+19195550100'],
  ])('passes the anchor’s other attributes on to %s', (_what, href) => {
    render(
      <AnyLink href={href} aria-current="page" className="font-medium">
        Work
      </AnyLink>
    );

    const link = screen.getByRole('link');

    expect([link.getAttribute('aria-current'), link.classList.contains('font-medium')]).toEqual(['page', true]);
  });

  // A caller that spreads an anchor's attributes onto the link cannot move where it opens.
  it('keeps an outside link in a new tab whatever attributes it is handed', () => {
    const handed = { target: '_self', rel: 'opener' };

    render(
      <AnyLink href={OUTSIDE} {...handed}>
        LinkedIn
      </AnyLink>
    );

    const link = screen.getByRole('link');

    expect([link.getAttribute('target'), link.getAttribute('rel')]).toEqual(['_blank', 'noopener']);
  });

  it('keeps a link to this site in this tab whatever attributes it is handed', () => {
    const handed = { target: '_blank' };

    render(
      <AnyLink href="tel:+19195550100" {...handed}>
        Call
      </AnyLink>
    );

    expect(screen.getByRole('link')).not.toHaveAttribute('target');
  });

  it.each([
    ['a site path', '/work'],
    ['an outside link', OUTSIDE],
  ])('tells the caller when %s is pressed', (_what, href) => {
    const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());

    render(
      <AnyLink href={href} onClick={onClick}>
        Work
      </AnyLink>
    );
    fireEvent.click(screen.getByRole('link'));

    expect(onClick).toHaveBeenCalledOnce();
  });
});
