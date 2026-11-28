/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { QuoteBand } from './quote-band';
import { quoteBandExample } from './quote-band.example';

const CONTACT = { phone: '(919) 555-0100', email: 'web@example.com' };

const renderBand = (): HTMLElement => {
  render(<QuoteBand {...quoteBandExample} {...CONTACT} />);

  return screen.getByRole('region', { name: 'Request a quote' });
};

describe('QuoteBand', () => {
  it('opens with the owner’s sentence, its bold words bold', () => {
    const band = renderBand();

    expect({ sentence: band.querySelector('p')?.textContent, bold: band.querySelector('strong')?.textContent }).toEqual(
      {
        sentence:
          "If one of the packages above doesn't fit your needs, tell us what you want for your website by choosing one of the following ways to let us know:",
        bold: 'tell us what you want',
      }
    );
  });

  // Decision: the band has no heading. The sentence leads it.
  it('has no heading', () => {
    renderBand();

    expect(screen.queryAllByRole('heading')).toEqual([]);
  });

  // Decision: the hero's navy, glow and rings, with straight edges and no spotlight.
  it('is the hero’s band without its angled edge', () => {
    const band = renderBand();

    expect(
      ['bg-ink', 'band-glow', 'band-rings', 'band-wedge', 'text-white'].map((name) => band.classList.contains(name))
    ).toEqual([true, true, true, false, true]);
  });

  it('offers the three ways in the owner’s order: the form, a call, the email', () => {
    renderBand();

    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/quote',
      'tel:+19195550100',
      'mailto:web@example.com',
    ]);
  });

  // The mobile action bar's Call colours: white fill, navy text.
  it('leads to the quote page with the white button, in sentence case', () => {
    renderBand();

    const button = screen.getByRole('link', { name: 'Request a quote' });

    expect(['bg-white', 'text-ink', 'bg-orange'].map((name) => button.classList.contains(name))).toEqual([
      true,
      true,
      false,
    ]);
  });

  it('dials the phone from Site settings with the outlined button, and says the number to a screen reader', () => {
    renderBand();

    const button = screen.getByRole('link', { name: 'Call (919) 555-0100' });

    expect(['border-ink-line', 'bg-orange', 'bg-white'].map((name) => button.classList.contains(name))).toEqual([
      true,
      false,
      false,
    ]);
  });

  // Owner's pick: an outlined button with an orange handset, not a solid orange button. The lighter orange is the
  // one that reads on a navy band, where the glow lightens the ground.
  it('leads the Call button with an orange handset that is not read out', () => {
    renderBand();

    const icon = screen.getByRole('link', { name: 'Call (919) 555-0100' }).querySelector('svg');

    expect([icon?.getAttribute('aria-hidden'), icon?.classList.contains('text-orange-light')]).toEqual(['true', true]);
  });

  it('shows only the word on the Call button', () => {
    renderBand();

    expect(
      screen.getByRole('link', { name: 'Call (919) 555-0100' }).querySelector('.sr-only')?.textContent?.trim()
    ).toBe('(919) 555-0100');
  });

  it('closes with the public email from Site settings, in the fixed words', () => {
    renderBand();

    expect(screen.getByRole('link', { name: 'web@example.com' }).parentElement).toHaveTextContent(
      'or email us at web@example.com'
    );
  });

  // White is the one outline that shows on navy.
  it('outlines each focused link in white', () => {
    renderBand();

    expect(screen.getAllByRole('link').map((link) => link.classList.contains('focus-visible:outline-white'))).toEqual([
      true,
      true,
      true,
    ]);
  });

  // Phone: two full-width stacked buttons, then the email line. From md up: one row.
  it('stacks the ways on a phone and sets them in one row from md up', () => {
    renderBand();

    const row = screen.getByRole('link', { name: 'Request a quote' }).parentElement;

    expect(['flex-col', 'md:flex-row', 'md:items-center'].map((name) => row?.classList.contains(name))).toEqual([
      true,
      true,
      true,
    ]);
  });
});
