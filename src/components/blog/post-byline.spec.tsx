/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { PostByline } from './post-byline';

describe('PostByline', () => {
  it('dates the post in words, with the moment it was published for a machine', () => {
    render(<PostByline publishedAt="2026-11-05T15:00:00.000Z" author="Pat Writer" />);

    expect(screen.getByText('November 5, 2026')).toHaveAttribute('datetime', '2026-11-05T15:00:00.000Z');
  });

  it('names who wrote the post on the line beneath the date', () => {
    render(<PostByline publishedAt="2026-11-05T15:00:00.000Z" author="Pat Writer" />);

    expect(screen.getByText('November 5, 2026').nextElementSibling).toHaveTextContent(/^by Pat Writer$/);
  });

  it('sets the name in the date’s own small, muted type', () => {
    render(<PostByline publishedAt="2026-11-05T15:00:00.000Z" author="Pat Writer" />);

    expect(screen.getByText('by Pat Writer').parentElement).toHaveClass('text-muted', 'text-sm');
  });
});
