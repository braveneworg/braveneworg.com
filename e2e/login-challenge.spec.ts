import { type APIResponse, expect, test } from '@playwright/test';

import { adminToken } from './admin';

const LOGIN_MUTATION = 'mutation { loginUser(email: "nobody@example.com", password: "x") { token } }';

const errorMessages = async (response: APIResponse): Promise<string[]> =>
  ((await response.json()) as { errors: { message: string }[] }).errors.map(({ message }) => message);

// Runs with Cloudflare's published Turnstile test keys, so the widget passes
// on its own and the challenge form submits itself.
test.describe('the admin login challenge', () => {
  test('the login page is behind the challenge, and a solved challenge opens it', async ({ page, request }) => {
    // With no admin yet (CI starts empty), Payload sends its login page on to
    // "create first user", and whether one exists would depend on which test
    // ran first.
    await adminToken(request);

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
