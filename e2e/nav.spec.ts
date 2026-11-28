/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, type Page, test } from '@playwright/test';

/** The opacity of the ring glow behind the logo mark: a pseudo-element on the box around the mark. */
const markGlowOpacity = (page: Page): Promise<string> =>
  page
    .getByRole('link', { name: 'Brave New Org home' })
    .locator('img')
    .evaluate((mark) => (mark.parentElement ? getComputedStyle(mark.parentElement, '::before').opacity : ''));

/** Where the header's three groups (the logo, the nav, the buttons) are centred, top to bottom: equal on one row. */
const rowCentres = (page: Page): Promise<number[]> =>
  page
    .locator('header')
    .first()
    .evaluate((header) =>
      [...(header.firstElementChild?.children ?? [])].map((child) => {
        const { top, height } = child.getBoundingClientRect();

        return Math.round(top + height / 2);
      })
    );

test.describe('header on a wide screen', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('the skip link and every header link are reachable in order from the keyboard', async ({ page }) => {
    await page.goto('/');

    const order: string[] = [];
    for (let step = 0; step < 10; step += 1) {
      await page.keyboard.press('Tab');
      order.push(((await page.locator(':focus').textContent()) ?? '').replace(/\s+/g, ' ').trim());
    }

    expect(order).toEqual([
      'Skip to content',
      'Brave New Org',
      'Home',
      'Services',
      'Work',
      'About',
      'Blog',
      'Contact',
      'Call (919) 434-7561',
      'Request a website audit',
    ]);
  });

  // From the first paint, with no client navigation first.
  test('the home link is the current page on a first visit to the landing page', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('link', { name: 'Brave New Org home' })).toHaveAttribute('aria-current', 'page');
  });

  // Owner decision (2026-11-21): Home is the first nav item. On the landing page it holds the ring glow, and the
  // logo mark beside it rests dark, so the header does not light two things for one page.
  test("the nav's Home link is the current page on the landing page, and lit", async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Main' });
    const home = nav.getByRole('link', { name: 'Home', exact: true });

    await expect(home).toHaveAttribute('aria-current', 'page');
    await expect(nav.locator('[data-nav-glow]')).toBeVisible();
    expect(await nav.getByRole('link').first().textContent()).toBe('Home');
    await expect.poll(() => markGlowOpacity(page)).toBe('0');
  });

  test("the nav's Home link is not the current page anywhere else", async ({ page }) => {
    await page.goto('/services');

    await expect(
      page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home', exact: true })
    ).not.toHaveAttribute('aria-current');
  });

  test('the logo mark still lights under the pointer on the landing page', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Brave New Org home' }).hover();

    await expect.poll(() => markGlowOpacity(page)).toBe('1');
  });

  test('the header stays on one row', async ({ page }) => {
    await page.goto('/');

    const centres = await rowCentres(page);

    // The logo, the nav and the buttons are centred on one line: none has wrapped below another.
    expect([centres.length, Math.max(...centres) - Math.min(...centres) <= 1]).toEqual([3, true]);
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

// An iPad held upright is 768 wide, the first width with the nav on show and the tightest: the logo and the six
// items share the first row with six pixels to spare, and the buttons take the second. Without the closer gap
// below 800 the nav dropped to a row of its own and the header stood three rows tall.
test.describe('header on a tablet held upright', () => {
  test.use({ viewport: { width: 768, height: 1024 } });

  test('the nav stands beside the logo, and the buttons below them', async ({ page }) => {
    await page.goto('/');

    const centres = await rowCentres(page);
    const [logo = 0, nav = 0, buttons = 0] = centres;

    expect([centres.length, Math.abs(logo - nav) <= 1, buttons > nav]).toEqual([3, true, true]);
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
    await expect(page.locator(':focus')).toHaveText('Home');

    await page.keyboard.press('Escape');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(menu).toBeFocused();
  });

  // The nav is behind the menu button here, so the logo mark is what says "home" in the header.
  test('the logo mark rests lit on the landing page, and the open menu names Home as the current page', async ({
    page,
  }) => {
    await page.goto('/');

    await expect.poll(() => markGlowOpacity(page)).toBe('1');

    await page.getByRole('button', { name: 'Menu' }).click();

    await expect(
      page.getByRole('navigation', { name: 'Main menu' }).getByRole('link', { name: 'Home', exact: true })
    ).toHaveAttribute('aria-current', 'page');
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
      // The header's own link: the quote band under the packages dials the same number.
      await expect(page.getByRole('banner').getByRole('link', { name: 'Call (919) 434-7561' })).toBeVisible();
      await expect(page.getByRole('navigation', { name: 'Quick actions' })).toBeVisible();
    }
  });
});
