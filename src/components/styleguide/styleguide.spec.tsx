/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen, within } from '@testing-library/react';

import { layoutBlocks } from '@/blocks';

import { Styleguide } from './styleguide';

const regionHeadings = (name: string): string[] =>
  within(screen.getByRole('region', { name }))
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent ?? '');

describe('Styleguide', () => {
  it('has a section for colours, type, spacing, primitives and blocks', () => {
    render(<Styleguide />);

    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .slice(0, 5)
        .map((heading) => heading.textContent)
    ).toEqual(['Colours', 'Type scale', 'Spacing', 'Primitives', 'Blocks']);
  });

  it('shows every colour token with its value', () => {
    render(<Styleguide />);

    expect(
      within(screen.getByRole('region', { name: 'Colours' }))
        .getAllByRole('term')
        .map((term) => term.textContent)
    ).toEqual([
      'ink #0B2545',
      'accent #1D5FD6',
      'accent-deep #174CAB',
      'tint #EEF3FB',
      'muted #3B4B66',
      'line #D5DEEC',
      'line-dashed #B7C6DF',
      'ink-soft #C9D6EA',
      'ink-line #4A6A99',
      'accent-soft #E3ECFB',
      'orange #F97316',
      'orange-light #FCA04C',
      'orange-deep #C2410C',
      'orange-soft #FFEDD5',
      'white #FFFFFF',
    ]);
  });

  it('shows every primitive', () => {
    render(<Styleguide />);

    expect(regionHeadings('Primitives')).toEqual([
      'Button',
      'Heading',
      'HeadingLink',
      'AnyLink',
      'Text',
      'Badge',
      'Card',
      'Field, Input and Textarea',
      'PhoneLink',
      'ImagePlaceholder',
      'PhoneFrame',
      'BrowserFrame',
      'LiveSiteLink',
      'RichText',
      'Container',
    ]);
  });

  // Block previews carry headings of their own, so each slug label is looked
  // up by name rather than by position.
  it('shows every block, labelled by its slug', () => {
    render(<Styleguide />);

    const blocks = within(screen.getByRole('region', { name: 'Blocks' }));

    expect(
      layoutBlocks
        .map(({ slug }) => slug)
        .filter((slug) => blocks.queryByRole('heading', { level: 3, name: slug }) === null)
    ).toEqual([]);
  });

  it('shows a field in its error state', () => {
    render(<Styleguide />);

    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription('Enter an email address.');
  });
});
