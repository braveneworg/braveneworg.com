/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { Text } from './text';

describe('Text', () => {
  it('renders a paragraph by default', () => {
    render(<Text>Body copy</Text>);

    expect(screen.getByText('Body copy').tagName).toBe('P');
  });

  it('renders a span when asked', () => {
    render(<Text as="span">Inline</Text>);

    expect(screen.getByText('Inline').tagName).toBe('SPAN');
  });

  // The Blueprint scale, phone size first and the desktop size from `md` up.
  it.each([
    ['lead', 'text-17', 'md:text-xl'],
    ['intro', 'text-15', 'md:text-lg'],
    ['body', 'text-base', 'md:text-17'],
    ['small', 'text-sm', 'md:text-base'],
    ['caption', 'text-13', 'md:text-15'],
  ] as const)('sizes the %s variant for a phone and a desktop', (size, phone, desktop) => {
    render(<Text size={size}>Sized</Text>);

    expect(screen.getByText('Sized')).toHaveClass(phone, desktop);
  });

  it('sets body copy in the text face', () => {
    render(<Text>Body copy</Text>);

    expect(screen.getByText('Body copy')).toHaveClass('font-text');
  });

  it('mutes secondary copy', () => {
    render(<Text tone="muted">Secondary</Text>);

    expect(screen.getByText('Secondary')).toHaveClass('text-muted');
  });
});
