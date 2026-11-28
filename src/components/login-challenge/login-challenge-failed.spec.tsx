/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { LoginChallengeFailed } from './login-challenge-failed';

describe('LoginChallengeFailed', () => {
  it('opens with the way back to the protected admin login', () => {
    render(<LoginChallengeFailed />);

    const [first] = screen.getAllByRole('link');

    expect([first?.textContent, first?.getAttribute('href')]).toEqual(['Try logging in again', '/admin/login']);
  });

  it('says what happened', () => {
    render(<LoginChallengeFailed />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent("That didn't check out.");
  });

  // The official video from YouTube's cookie-free host, autoplaying. The site
  // never hosts the file; the player and the browser cache keep it from
  // downloading again on every visit.
  it('embeds the official video, autoplaying', () => {
    render(<LoginChallengeFailed />);

    const video = screen.getByTitle('Rick Astley, Never Gonna Give You Up (official video)');

    expect({
      tag: video.tagName,
      src: video.getAttribute('src'),
      allow: video.getAttribute('allow'),
    }).toEqual({
      tag: 'IFRAME',
      src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&playsinline=1',
      allow: 'autoplay; encrypted-media; picture-in-picture',
    });
  });
});
