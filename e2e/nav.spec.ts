import { expect, test } from '@playwright/test';

test.describe('header on a wide screen', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('the skip link and every header link are reachable in order from the keyboard', async ({ page }) => {
    await page.goto('/');

    const order: string[] = [];
    for (let step = 0; step < 9; step += 1) {
      await page.keyboard.press('Tab');
      order.push(((await page.locator(':focus').textContent()) ?? '').replace(/\s+/g, ' ').trim());
    }

    expect(order).toEqual([
      'Skip to content',
      'Brave New Org',
      'Services',
      'Work',
      'About',
      'Blog',
      'Contact',
      'Call (919) 555-0100',
      'Request a website audit',
    ]);
  });

  test('the skip link moves to the main content', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/#main-content$/);
  });

  test('a nav link opens its page from the keyboard', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Services' }).focus();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/\/services$/);
  });
});

test.describe('header on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the menu opens, is walked and closes from the keyboard', async ({ page }) => {
    await page.goto('/');
    const menu = page.getByRole('button', { name: 'Menu' });

    await menu.focus();
    await page.keyboard.press('Enter');
    await expect(menu).toHaveAttribute('aria-expanded', 'true');

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveText('Services');

    await page.keyboard.press('Escape');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(menu).toBeFocused();
  });

  test('the phone number and the sticky Call and Get-audit bar are on every page', async ({ page }) => {
    for (const path of [
      '/',
      '/services',
      '/work/north-carolina-pro-services',
      '/web-design/wake-forest',
      '/audit',
      '/contact',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('link', { name: 'Call (919) 555-0100' })).toBeVisible();
      await expect(page.getByRole('navigation', { name: 'Quick actions' })).toBeVisible();
    }
  });
});
