/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { Heading, MAIN_HEADING_ID } from './heading';

describe('Heading', () => {
  it('renders an h2 by default', () => {
    render(<Heading>Packages</Heading>);

    expect(screen.getByRole('heading', { level: 2, name: 'Packages' })).toBeInTheDocument();
  });

  it('renders the level it is given, independent of its size', () => {
    render(
      <Heading level={1} size="md">
        Small h1
      </Heading>
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('text-2xl');
  });

  it('uses the display face', () => {
    render(<Heading level={3}>Card title</Heading>);

    expect(screen.getByRole('heading', { level: 3 })).toHaveClass('font-display');
  });

  // The Blueprint scale, phone size first and the desktop size from `md` up.
  it.each([
    ['display', 'text-38', 'md:text-56'],
    ['xl', 'text-28', 'md:text-40'],
    ['lg', 'text-26', 'md:text-4xl'],
    ['md', 'text-2xl', 'md:text-3xl'],
    ['feature', 'text-xl', 'md:text-32'],
    ['sm', 'text-19', 'md:text-2xl'],
  ] as const)('sizes the %s heading for a phone and a desktop', (size, phone, desktop) => {
    render(<Heading size={size}>Sized</Heading>);

    expect(screen.getByRole('heading')).toHaveClass(phone, desktop);
  });

  it('is the section size unless told otherwise', () => {
    render(<Heading>Section</Heading>);

    expect(screen.getByRole('heading')).toHaveClass('text-28');
  });

  it('names the id the skip link points at', () => {
    expect(MAIN_HEADING_ID).toBe('main');
  });

  it('gives an h1 the id the skip link points at', () => {
    render(<Heading level={1}>Web design in Wake Forest</Heading>);

    expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('id', MAIN_HEADING_ID);
  });

  // Every h1 is a skip target, so a caller cannot rename one out of the link's reach.
  it('keeps that id on an h1 that is handed another', () => {
    render(
      <Heading level={1} id="page-title">
        Services
      </Heading>
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('id', MAIN_HEADING_ID);
  });

  it('gives no id to a heading below the h1', () => {
    render(<Heading>Packages</Heading>);

    expect(screen.getByRole('heading', { level: 2 })).not.toHaveAttribute('id');
  });

  it('passes an id through for aria-labelledby', () => {
    render(<Heading id="faq-heading">Questions</Heading>);

    expect(screen.getByRole('heading')).toHaveAttribute('id', 'faq-heading');
  });
});
