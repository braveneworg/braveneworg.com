/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen, within } from '@testing-library/react';

import { SiteFooter } from './site-footer';

const MAPS = 'https://www.google.com/maps/search/?api=1&query=Wake+Forest%2C+NC';

interface Overrides {
  towns?: { name: string; slug: string }[];
  mapsUrl?: string | null;
  contactNote?: string | null;
  cookieSettings?: boolean;
}

const renderFooter = ({
  towns = [{ name: 'Wake Forest', slug: 'wake-forest' }],
  mapsUrl = MAPS,
  contactNote = null,
  cookieSettings,
}: Overrides = {}): void => {
  render(
    <SiteFooter
      links={[{ label: 'Services', href: '/services' }]}
      externalLinks={[{ label: 'mkelley33.com', href: 'https://mkelley33.com' }]}
      towns={towns}
      legal="Brave New Org, LLC"
      phone="(919) 555-0100"
      email="hello@example.com"
      locality="Wake Forest"
      region="NC"
      mapsUrl={mapsUrl}
      contactNote={contactNote}
      cookieSettings={cookieSettings}
    />
  );
};

describe('SiteFooter', () => {
  // A printed page is the document alone: an invoice or an estimate a client keeps.
  it('is left off a printed page', () => {
    renderFooter();

    expect(screen.getByRole('contentinfo')).toHaveClass('print:hidden');
  });

  it('is the page footer landmark', () => {
    renderFooter();

    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  // The chosen boards close the page light: the paper band under a hairline, on every screen.
  it('closes the page on paper under a hairline', () => {
    renderFooter();

    expect(screen.getByRole('contentinfo')).toHaveClass('bg-paper', 'border-t', 'border-line');
  });

  it('clears the fixed action bar below lg', () => {
    renderFooter();

    expect(screen.getByRole('contentinfo')).toHaveClass('pb-28', 'lg:pb-12');
  });

  // The footer leads with the number: 28px on a phone, 44px from md up, in the display face.
  it('leads with the number set large, as a tel: link', () => {
    renderFooter();

    const number = screen.getByRole('link', { name: '(919) 555-0100' });

    expect([number.getAttribute('href'), number.className]).toEqual([
      'tel:+19195550100',
      expect.stringMatching(/\bfont-display\b.*\btext-28\b.*\bmd:text-44\b/),
    ]);
  });

  // 3e · 2: the handset before the number is the darker orange; the number stays ink.
  it('draws the handset before the number in the darker orange', () => {
    renderFooter();

    expect(screen.getByRole('link', { name: '(919) 555-0100' }).querySelector('svg')).toHaveClass('text-orange-deep');
  });

  it('follows the number with the contact note when there is one', () => {
    renderFooter({ contactNote: 'Call or text.' });

    expect(screen.getByText(/Call or text\./)).toBeInTheDocument();
  });

  it('leaves the note out when the owner has not set one', () => {
    renderFooter();

    expect(screen.queryByText(/Call or text/)).not.toBeInTheDocument();
  });

  // Every mention of the town links to its map.
  it('links every mention of the town to its map', () => {
    renderFooter();

    expect(
      screen
        .getAllByRole('link', { name: 'Wake Forest, NC (opens in a new tab)' })
        .map((link) => link.getAttribute('href'))
    ).toEqual([MAPS, MAPS]);
  });

  it('names the town in plain text until a map is set', () => {
    renderFooter({ mapsUrl: null });

    expect([
      screen.queryByRole('link', { name: /^Wake Forest, NC/ }),
      screen.getByRole('contentinfo').textContent,
    ]).toEqual([null, expect.stringContaining('Wake Forest, NC')]);
  });

  it('lists the site links under Company', () => {
    renderFooter();

    const nav = screen.getByRole('navigation', { name: 'Footer' });

    expect([
      within(nav).getByText('Company'),
      within(nav).getByRole('link', { name: 'Services' }).getAttribute('href'),
    ]).toEqual([expect.anything(), '/services']);
  });

  it('links each town page in the service area', () => {
    renderFooter();

    expect(screen.getByRole('link', { name: 'Wake Forest' })).toHaveAttribute('href', '/web-design/wake-forest');
  });

  it('reads the service area as one sentence', () => {
    renderFooter({
      towns: [
        { name: 'Wake Forest', slug: 'wake-forest' },
        { name: 'Raleigh', slug: 'raleigh' },
        { name: 'Durham', slug: 'durham' },
      ],
    });

    expect(screen.getByText('Service area').nextElementSibling).toHaveTextContent(
      'Serving Wake Forest, Raleigh, Durham.'
    );
  });

  it('links the outside sites with the company links', () => {
    renderFooter();

    expect(
      within(screen.getByRole('navigation', { name: 'Footer' })).getByRole('link', {
        name: 'mkelley33.com (opens in a new tab)',
      })
    ).toHaveAttribute('href', 'https://mkelley33.com');
  });

  // A visitor who answered the analytics question can change the answer from any page.
  it('closes the company links with Cookie settings when analytics asks for consent', () => {
    renderFooter({ cookieSettings: true });

    const items = within(screen.getByRole('navigation', { name: 'Footer' })).getAllByRole('listitem');

    expect(within(items.at(-1) ?? document.body).getByRole('button', { name: 'Cookie settings' })).toBeInTheDocument();
  });

  it('underlines Cookie settings like the links beside it', () => {
    renderFooter({ cookieSettings: true });

    expect(screen.getByRole('button', { name: 'Cookie settings' })).toHaveClass(
      'underline',
      'text-ink',
      'focus-visible:outline-accent'
    );
  });

  it('has no Cookie settings while nothing asks for consent', () => {
    renderFooter();

    expect(screen.queryByRole('button', { name: 'Cookie settings' })).not.toBeInTheDocument();
  });

  it('gives the email as a link, under the company line', () => {
    renderFooter();

    expect(screen.getByRole('link', { name: 'hello@example.com' })).toHaveAttribute('href', 'mailto:hello@example.com');
  });

  it('shows the legal line', () => {
    renderFooter();

    expect(screen.getByRole('contentinfo')).toHaveTextContent('Brave New Org, LLC');
  });
});

/** What a link shows of where it opens: its target, its `rel`, how many up-right arrows. */
const opening = (anchor: HTMLElement): (string | number | null)[] => [
  anchor.getAttribute('target'),
  anchor.getAttribute('rel'),
  anchor.querySelectorAll('svg.lucide-arrow-up-right').length,
];

// Owner rule (2026-11-21): an outside link opens in a new tab and ends in the up-right arrow.
describe('SiteFooter with outside links', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
  });

  it('opens every mention of the town’s map in a new tab, closed by the arrow', () => {
    renderFooter();

    expect(screen.getAllByRole('link', { name: 'Wake Forest, NC (opens in a new tab)' }).map(opening)).toEqual([
      ['_blank', 'noopener', 1],
      ['_blank', 'noopener', 1],
    ]);
  });

  it('opens the outside sites among the company links the same way', () => {
    renderFooter();

    expect(opening(screen.getByRole('link', { name: 'mkelley33.com (opens in a new tab)' }))).toEqual([
      '_blank',
      'noopener',
      1,
    ]);
  });

  it('keeps the links to this site, the number and the email in this tab', () => {
    renderFooter();

    expect(
      ['Services', 'Wake Forest', '(919) 555-0100', 'hello@example.com'].map((name) =>
        opening(screen.getByRole('link', { name }))
      )
    ).toEqual(Array.from({ length: 4 }, () => [null, null, 0]));
  });

  // The two lists are the owner's grouping in the admin; where a link opens is read from its address.
  it('reads where a link opens from its address, not from the list it was entered in', () => {
    render(
      <SiteFooter
        links={[{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/someone' }]}
        externalLinks={[{ label: 'Our audit', href: 'https://braveneworg.com/audit' }]}
        towns={[]}
        legal="Brave New Org, LLC"
        phone="(919) 555-0100"
        email="hello@example.com"
        locality="Wake Forest"
        region="NC"
      />
    );

    expect([
      opening(screen.getByRole('link', { name: 'LinkedIn (opens in a new tab)' })),
      opening(screen.getByRole('link', { name: 'Our audit' })),
    ]).toEqual([
      ['_blank', 'noopener', 1],
      [null, null, 0],
    ]);
  });
});
