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
      'Call (919) 434-7561',
      'Request a website audit',
    ]);
  });

  // The glow rests behind the name on the landing page from the first paint, with no client navigation first.
  test('the home link is the current page on a first visit to the landing page', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('link', { name: 'Brave New Org home' })).toHaveAttribute('aria-current', 'page');
  });

  test("the skip link moves to the page's h1, and the next Tab goes on from there", async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/#main$/);
    await expect(page.locator(':target')).toHaveJSProperty('tagName', 'H1');

    // Past the header: the next stop is in the content, not back on the brand link.
    await page.keyboard.press('Tab');
    await expect(page.locator('main :focus')).toHaveCount(1);
  });

  test('the current section is named for assistive technology and lit', async ({ page }) => {
    await page.goto('/work/north-carolina-pro-services');
    const nav = page.getByRole('navigation', { name: 'Main' });

    await expect(nav.getByRole('link', { name: 'Work' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.locator('[data-nav-glow]')).toBeVisible();
  });

  test('the glow slides to a hovered link and back', async ({ page }) => {
    await page.goto('/work');
    const nav = page.getByRole('navigation', { name: 'Main' });
    const glow = nav.locator('[data-nav-glow]');
    const position = (): Promise<string> => glow.evaluate((element) => element.style.getPropertyValue('--glow-x'));
    const resting = await position();

    await nav.getByRole('link', { name: 'About' }).hover();
    await expect.poll(position).not.toBe(resting);

    await page.mouse.move(640, 400);
    await expect.poll(position).toBe(resting);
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

  test('the menu names the current page', async ({ page }) => {
    await page.goto('/work/north-carolina-pro-services');
    await page.getByRole('button', { name: 'Menu' }).click();

    await expect(
      page.getByRole('navigation', { name: 'Main menu' }).getByRole('link', { name: 'Work' })
    ).toHaveAttribute('aria-current', 'page');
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
      await expect(page.getByRole('link', { name: 'Call (919) 434-7561' })).toBeVisible();
      await expect(page.getByRole('navigation', { name: 'Quick actions' })).toBeVisible();
    }
  });
});
