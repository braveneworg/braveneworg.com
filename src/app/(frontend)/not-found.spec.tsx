/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import NotFound, { metadata } from './not-found';

describe('Not found page', () => {
  it('is titled as a missing page', () => {
    expect(metadata.title).toBe('Page not found');
  });

  // Without this the layout's `index, follow` went out beside the `noindex` Next adds to a 404.
  it('asks to stay out of search', () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it('says the page was not found', () => {
    render(<NotFound />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Page not found');
  });

  // 3e · 2: an eyebrow on white is the darker orange.
  it('sets the 404 eyebrow in the darker orange', () => {
    render(<NotFound />);

    expect(screen.getByText('404')).toHaveClass('text-orange-deep');
  });

  it('offers a way home and the audit', () => {
    render(<NotFound />);

    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/', '/services', '/audit']);
  });
});
