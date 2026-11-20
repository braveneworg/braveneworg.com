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

    expect(screen.getAllByRole('link', { name: 'Wake Forest, NC' }).map((link) => link.getAttribute('href'))).toEqual([
      MAPS,
      MAPS,
    ]);
  });

  it('names the town in plain text until a map is set', () => {
    renderFooter({ mapsUrl: null });

    expect([
      screen.queryByRole('link', { name: 'Wake Forest, NC' }),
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
      within(screen.getByRole('navigation', { name: 'Footer' })).getByRole('link', { name: 'mkelley33.com' })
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
