/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen, within } from '@testing-library/react';

import { DocumentLines, DocumentSheet } from './document-sheet';

const FROM = {
  businessName: 'Brave New Org, LLC',
  ownerName: 'Pat Owner',
  phone: '(919) 555-0100',
  email: 'web@example.com',
};
const LINES = [
  { key: 'line-1', description: 'Launch Site, deposit', amount: 1200 },
  { key: 'line-2', description: 'Online booking', amount: 375.5 },
];

const renderSheet = (props: Partial<Parameters<typeof DocumentSheet>[0]> = {}): void => {
  render(
    <DocumentSheet
      kind="Invoice"
      number="INV-1001"
      standing="Due November 29, 2026"
      from={FROM}
      clientLabel="Bill to"
      clientName="Casey Client"
      dates={[
        { label: 'Date sent', isoDate: '2026-11-22T20:00:00.000Z' },
        { label: 'Date due', isoDate: '2026-11-29T12:00:00.000Z' },
      ]}
      {...props}
    >
      <p>What follows the sheet’s head.</p>
    </DocumentSheet>
  );
};

/** The cells of each body or foot row of the one table on the page, as text. */
const rowsOf = (section: 'tbody' | 'tfoot'): string[][] =>
  [...(screen.getByRole('table').querySelector(section)?.querySelectorAll('tr') ?? [])].map((row) =>
    [...row.children].map((cell) => cell.textContent ?? '')
  );

describe('DocumentSheet', () => {
  it('is headed by the kind of document and its number, as the page’s h1', () => {
    renderSheet();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Invoice INV-1001');
  });

  it('says where the document stands beside its heading', () => {
    renderSheet();

    expect(screen.getByText('Due November 29, 2026').tagName).toBe('P');
  });

  // An invoice is from the business, and names the owner as the person to contact.
  it('says who it is from: the business, then the owner', () => {
    renderSheet();

    const from = screen.getByRole('group', { name: 'From' });

    expect([...from.querySelectorAll('p')].slice(0, 2).map((line) => line.textContent)).toEqual([
      'Brave New Org, LLC',
      'Pat Owner',
    ]);
  });

  it('gives the phone as a number to call and the email as an address to write to', () => {
    renderSheet();

    const from = within(screen.getByRole('group', { name: 'From' }));

    expect([
      from.getByRole('link', { name: '(919) 555-0100' }).getAttribute('href'),
      from.getByRole('link', { name: 'web@example.com' }).getAttribute('href'),
    ]).toEqual(['tel:+19195550100', 'mailto:web@example.com']);
  });

  it('names the client under the label it is given', () => {
    renderSheet();

    expect(within(screen.getByRole('region', { name: 'Bill to' })).getByText('Casey Client').tagName).toBe('P');
  });

  it('writes each date out, and marks it up as a date', () => {
    renderSheet();

    expect(
      [...document.querySelectorAll('time')].map((time) => [time.textContent, time.getAttribute('datetime')])
    ).toEqual([
      ['November 22, 2026', '2026-11-22T20:00:00.000Z'],
      ['November 29, 2026', '2026-11-29T12:00:00.000Z'],
    ]);
  });

  it('leaves out a date the document does not have', () => {
    renderSheet({ dates: [{ label: 'Date sent', isoDate: '2026-11-22T20:00:00.000Z' }, { label: 'Date due' }] });

    expect(screen.queryByText('Date due')).toBeNull();
  });

  it('shows a note under the heading when it is given one', () => {
    renderSheet({ note: 'From estimate EST-1003' });

    expect(screen.getByText('From estimate EST-1003').tagName).toBe('P');
  });

  it('draws what it is handed below its head', () => {
    renderSheet();

    expect(screen.getByText('What follows the sheet’s head.').tagName).toBe('P');
  });
});

describe('DocumentLines', () => {
  it('is a table of what was done and what it costs', () => {
    render(<DocumentLines lineItems={LINES} totalLabel="Total" total={1575.5} />);

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['What was done', 'Cost']);
  });

  it('names the table for a screen reader', () => {
    render(<DocumentLines lineItems={LINES} totalLabel="Total" total={1575.5} />);

    expect(screen.getByRole('table', { name: 'Line items' }).tagName).toBe('TABLE');
  });

  // A column of costs reads as a column only when every one shows its cents.
  it('lists every line item with its cost, to the cent', () => {
    render(<DocumentLines lineItems={LINES} totalLabel="Total" total={1575.5} />);

    expect(rowsOf('tbody')).toEqual([
      ['Launch Site, deposit', '$1,200.00'],
      ['Online booking', '$375.50'],
    ]);
  });

  // The total closes the list of line items.
  it('closes the list with the total, under the label it is given', () => {
    render(<DocumentLines lineItems={LINES} totalLabel="Estimated total" total={1575.5} />);

    expect(rowsOf('tfoot')).toEqual([['Estimated total', '$1,575.50']]);
  });

  // Where an invoice took a code, the discount and the amount owed follow the total.
  it('follows the total with the promo code’s discount and the amount owed', () => {
    render(
      <DocumentLines
        lineItems={LINES}
        totalLabel="Total"
        total={1575.5}
        discount={{ promo: { code: 'TWKWTMC', percent: 20 }, amountOwed: 1260.4 }}
      />
    );

    expect(rowsOf('tfoot')).toEqual([
      ['Total', '$1,575.50'],
      ['Promo code TWKWTMC, 20% off', '−$315.10'],
      ['Amount owed', '$1,260.40'],
    ]);
  });

  it('keeps a line’s own line breaks', () => {
    render(
      <DocumentLines
        lineItems={[{ key: 'line-1', description: 'Design\nBuild', amount: 100 }]}
        totalLabel="Total"
        total={100}
      />
    );

    expect(screen.getByText(/Design/).classList.contains('whitespace-pre-line')).toBe(true);
  });
});
