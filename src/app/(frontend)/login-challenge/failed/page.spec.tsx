/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import LoginChallengeFailedPage, { metadata } from './page';

describe('Login challenge failed page', () => {
  it('offers the way back to the login before anything else', () => {
    render(<LoginChallengeFailedPage />);

    expect(screen.getAllByRole('link')[0]).toHaveAttribute('href', '/admin/login');
  });

  it('plays the video', () => {
    render(<LoginChallengeFailedPage />);

    expect(screen.getByTitle(/Never Gonna Give You Up/).getAttribute('src')).toContain('autoplay=1');
  });

  it('stays out of search results', () => {
    expect(metadata.robots).toMatchObject({ index: false, follow: false });
  });
});
