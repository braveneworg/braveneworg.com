/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';

import { render, screen } from '@testing-library/react';

import { LoginChallengeForm } from '@/components/login-challenge/login-challenge-form';
import { issueLoginPass, LOGIN_CHALLENGE_COOKIE } from '@/lib/login-challenge';

import LoginChallengePage, { metadata } from './page';

vi.mock('@/components/login-challenge/login-challenge-form', () => ({
  LoginChallengeForm: vi.fn(() => <form aria-label="Login challenge" />),
}));
vi.mock('next/server', () => ({ connection: vi.fn(async () => undefined) }));

const withCookie = (value: string | undefined): void => {
  vi.mocked(cookies).mockResolvedValue({
    get: (name: string) => (name === LOGIN_CHALLENGE_COOKIE && value !== undefined ? { name, value } : undefined),
  } as unknown as Awaited<ReturnType<typeof cookies>>);
};

describe('Login challenge page', () => {
  beforeEach(() => {
    vi.stubEnv('PAYLOAD_SECRET', 'test-secret');
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
    vi.mocked(headers).mockResolvedValue(new Headers({ 'x-nonce': 'n0nce' }));
    withCookie(undefined);
  });

  it('explains the check in the page h1, then shows the challenge', async () => {
    render(await LoginChallengePage());

    expect([
      screen.getByRole('heading', { level: 1 }).textContent,
      screen.getByRole('form', { name: 'Login challenge' }),
    ]).toEqual(['Before you log in', expect.anything()]);
  });

  it('hands the site key and the CSP nonce to the form', async () => {
    render(await LoginChallengePage());

    expect(vi.mocked(LoginChallengeForm).mock.calls[0]?.[0]).toEqual({
      siteKey: '1x00000000000000000000AA',
      nonce: 'n0nce',
    });
  });

  it('renders without a site key, so a missing variable never breaks the page', async () => {
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', undefined);

    render(await LoginChallengePage());

    expect(vi.mocked(LoginChallengeForm).mock.calls[0]?.[0]).toMatchObject({ siteKey: '' });
  });

  it('skips the challenge for a visitor who already holds a pass', async () => {
    withCookie(issueLoginPass() ?? '');

    await LoginChallengePage();

    expect(redirect).toHaveBeenCalledWith('/admin/login');
  });

  it('ignores an expired or forged pass', async () => {
    withCookie('1.0000000000000000000000000000000000000000000000000000000000000000');

    render(await LoginChallengePage());

    expect([vi.mocked(redirect).mock.calls, screen.getByRole('form', { name: 'Login challenge' })]).toEqual([
      [],
      expect.anything(),
    ]);
  });

  // The pass check reads the clock, which Cache Components refuses during a
  // prerender; the page is per request anyway, since it reads a cookie.
  it('renders only at request time', async () => {
    await LoginChallengePage();

    expect(connection).toHaveBeenCalledOnce();
  });

  it('stays out of search results', () => {
    expect(metadata.robots).toMatchObject({ index: false, follow: false });
  });
});
