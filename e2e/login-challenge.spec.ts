/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { type APIResponse, expect, test } from '@playwright/test';

const LOGIN_MUTATION = 'mutation { loginUser(email: "nobody@example.com", password: "x") { token } }';

const errorMessages = async (response: APIResponse): Promise<string[]> =>
  ((await response.json()) as { errors: { message: string }[] }).errors.map(({ message }) => message);

// Runs with Cloudflare's published Turnstile test keys, so the widget passes
// on its own and the challenge form submits itself.
test.describe('the admin login challenge', () => {
  // With no admin yet (CI starts empty), Payload would send its login page on
  // to "create first user"; global setup (`e2e/global-setup.ts`) has made one.
  test('the login page is behind the challenge, and a solved challenge opens it', async ({ page }) => {
    await page.goto('/admin/login');
    await expect(page).toHaveURL(/\/login-challenge$/);

    await expect(page).toHaveURL(/\/admin\/login/, { timeout: 30_000 });
  });

  test('a failed challenge lands on the video, with the way back at the top', async ({ page }) => {
    await page.goto('/login-challenge/failed');

    await expect(page.getByRole('link', { name: 'Try logging in again' })).toHaveAttribute('href', '/admin/login');
    await expect(page.locator('iframe[title*="Never Gonna Give You Up"]')).toBeVisible();
  });

  test('the login request is refused without the challenge', async ({ request }) => {
    const response = await request.post('/api/users/login', { data: { email: 'nobody@example.com', password: 'x' } });

    expect([response.status(), await response.json()]).toEqual([
      403,
      { errors: [{ message: 'Complete the login challenge at /login-challenge first.' }] },
    ]);
  });

  // The challenge is on the login, not on one URL: GraphQL logs in too.
  test('a GraphQL login is refused without the challenge', async ({ request }) => {
    const response = await request.post('/api/graphql', { data: { query: LOGIN_MUTATION } });

    expect(await errorMessages(response)).toEqual(['Complete the login challenge at /login-challenge first.']);
  });

  // With a token (Cloudflare's test secret accepts any) the same request gets
  // as far as the credentials, so it is the challenge that refused it above.
  test('a GraphQL login that carries a Turnstile token reaches the credentials', async ({ request }) => {
    const response = await request.post('/api/graphql', {
      data: { query: LOGIN_MUTATION },
      headers: { 'x-turnstile-token': 'e2e-run' },
    });

    expect(await errorMessages(response)).toEqual(['The email or password provided is incorrect.']);
  });
});
