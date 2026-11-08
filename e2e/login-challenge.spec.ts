import { expect, test } from '@playwright/test';

// Runs with Cloudflare's published Turnstile test keys, so the widget passes
// on its own and the challenge form submits itself.
test.describe('the admin login challenge', () => {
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
});
