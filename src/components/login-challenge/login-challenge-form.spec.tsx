/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { Turnstile } from '@/components/forms/turnstile';

import { LoginChallengeForm } from './login-challenge-form';

vi.mock('@/components/forms/turnstile', () => ({ Turnstile: vi.fn(() => <div data-widget />) }));
vi.mock('@/lib/actions/pass-login-challenge', () => ({ passLoginChallenge: vi.fn() }));

describe('LoginChallengeForm', () => {
  it('is a form named for assistive technology', () => {
    render(<LoginChallengeForm siteKey="1x00000000000000000000AA" nonce="n0nce" />);

    expect(screen.getByRole('form', { name: 'Login challenge' })).toBeInTheDocument();
  });

  it('renders the widget with the site key and nonce, set to submit as soon as it passes', () => {
    render(<LoginChallengeForm siteKey="1x00000000000000000000AA" nonce="n0nce" />);

    expect(vi.mocked(Turnstile).mock.calls[0]?.[0]).toEqual({
      siteKey: '1x00000000000000000000AA',
      nonce: 'n0nce',
      submitOnSuccess: true,
    });
  });

  it('keeps a submit button for a widget that asks for a click', () => {
    render(<LoginChallengeForm siteKey="1x00000000000000000000AA" />);

    expect(screen.getByRole('button', { name: 'Continue to the login' })).toHaveAttribute('type', 'submit');
  });
});
