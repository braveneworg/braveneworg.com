/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { Heading } from '@/components/ui/heading';

import { SkipLink } from './skip-link';

describe('SkipLink', () => {
  it("jumps to the page's h1", () => {
    render(<SkipLink />);

    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
  });

  it('lands on the h1 the Heading primitive renders', () => {
    render(
      <>
        <SkipLink />
        <Heading level={1}>Services</Heading>
      </>
    );
    const href = screen.getByRole('link', { name: 'Skip to content' }).getAttribute('href');

    expect(href).toBe(`#${screen.getByRole('heading', { level: 1 }).id}`);
  });

  it('stays hidden until it receives focus', () => {
    render(<SkipLink />);

    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveClass('sr-only', 'focus:not-sr-only');
  });
});
