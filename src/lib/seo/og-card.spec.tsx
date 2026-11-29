/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { OG_SIZE, OgCard } from './og-card';

describe('OgCard', () => {
  it('shows the title and the section it belongs to', () => {
    render(<OgCard eyebrow="Services" title="Launch Site" />);

    expect([screen.getByText('Launch Site').textContent, screen.getByText('Services').textContent]).toEqual([
      'Launch Site',
      'Services',
    ]);
  });

  it('signs every card with the business name', () => {
    render(<OgCard eyebrow="Work" title="North Carolina Pro Services" />);

    expect(screen.getByText('Brave New Org, LLC')).toBeInTheDocument();
  });

  // The card's rule beside the name is the page's letterhead rule: orange since 3e · 2.
  it('rules the signature in the orange', () => {
    render(<OgCard eyebrow="Work" title="North Carolina Pro Services" />);

    expect(screen.getByText('Brave New Org, LLC').firstElementChild).toHaveStyle({ background: '#F97316' });
  });

  it('is sized for Open Graph', () => {
    expect(OG_SIZE).toEqual({ width: 1200, height: 630 });
  });
});
