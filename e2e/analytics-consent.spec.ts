/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { randomInt } from 'node:crypto';

import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Every domain the Google tag loads from or reports to. */
const GOOGLE_DOMAINS = ['googletagmanager.com', 'google-analytics.com', 'google.com'];

const isGoogle = ({ hostname }: URL): boolean =>
  GOOGLE_DOMAINS.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));

/**
 * The measurement ID the site under test was built with. The banner and the
 * tag exist only in a build that has one, so the run needs it too: CI sets a
 * placeholder, and a local run sets the same one for the build and the run.
 */
const measurementId = (): string => {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  if (!id) {
    throw new Error('NEXT_PUBLIC_GA_MEASUREMENT_ID must be set for the build and for the e2e run');
  }

  return id;
};

// A first visit: no answer in the browser, where every other spec starts from a refusal.
test.use({ storageState: { cookies: [], origins: [] } });

/**
 * Answers every Google host with an empty script, so the run never leaves the
 * machine, and returns the list those requests are added to. Also records
 * what the page's CSP refuses.
 */
const watchGoogle = async (page: Page): Promise<string[]> => {
  const requests: string[] = [];

  await page.route(isGoogle, async (route) => {
    requests.push(route.request().url());
    await route.fulfill({ contentType: 'application/javascript', body: '' });
  });
  await page.addInitScript(() => {
    const refused: string[] = [];

    Reflect.set(globalThis, 'cspRefused', refused);
    document.addEventListener('securitypolicyviolation', ({ violatedDirective, blockedURI }) => {
      refused.push(`${violatedDirective} ${blockedURI}`);
    });
  });

  return requests;
};

const banner = (page: Page): Locator => page.getByRole('region', { name: 'Analytics cookies' });

const cspRefused = (page: Page): Promise<string[]> =>
  page.evaluate(() => Reflect.get(globalThis, 'cspRefused') as string[]);

const analyticsCookies = (page: Page): Promise<string[]> =>
  page.evaluate(() => document.cookie.split('; ').filter((cookie) => cookie.startsWith('_ga')));

/**
 * The key events the site has handed the tag so far, by name. The stand-in
 * tag sends nothing on, so the commands stay in the data layer as given.
 * `undefined` on a page where Google's snippet never ran.
 */
const keyEvents = (page: Page): Promise<unknown[] | undefined> =>
  page.evaluate(() =>
    (Reflect.get(globalThis, 'dataLayer') as ArrayLike<unknown>[] | undefined)
      ?.map((command) => Array.from(command))
      .filter(([command]) => command === 'event')
      .map(([, name]) => name)
  );

test('a first visit is asked, and nothing is requested from Google or stored before an answer', async ({ page }) => {
  const requests = await watchGoogle(page);

  await page.goto('/');
  await expect(banner(page)).toBeVisible();
  await page.goto('/services');
  await expect(banner(page)).toBeVisible();

  expect({ requests, cookies: await analyticsCookies(page) }).toEqual({ requests: [], cookies: [] });
});

test('No thanks puts the question away for good and loads nothing from Google', async ({ page }) => {
  const requests = await watchGoogle(page);

  await page.goto('/');
  await banner(page).getByRole('button', { name: 'No thanks' }).click();
  await expect(banner(page)).toBeHidden();
  await page.goto('/services');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(banner(page)).toBeHidden();

  expect(requests).toEqual([]);
});

test('Allow loads the Google tag under the CSP, on that page and the ones after it', async ({ page }) => {
  const requests = await watchGoogle(page);
  const tag = `https://www.googletagmanager.com/gtm.js?id=${measurementId()}`;

  await page.goto('/');
  await banner(page).getByRole('button', { name: 'Allow' }).click();
  await expect(banner(page)).toBeHidden();
  await expect.poll(() => requests).toEqual([tag]);

  // Google's snippet ran: storage denied by default, analytics alone granted, then the tag started.
  const commands = await page.evaluate(() =>
    (Reflect.get(globalThis, 'dataLayer') as ArrayLike<unknown>[]).map((command) => Array.from(command).slice(0, 2))
  );
  expect(commands.slice(0, 3)).toEqual([
    ['consent', 'default'],
    ['consent', 'update'],
    ['js', expect.anything()],
  ]);
  expect(await cspRefused(page)).toEqual([]);

  // A later page loads the tag without asking again.
  await page.goto('/services');
  await expect.poll(() => requests).toEqual([tag, tag]);
  await expect(banner(page)).toBeHidden();
  expect(await cspRefused(page)).toEqual([]);
});

// Four of the key events are a press on a link, wherever it is drawn. The quote band has three of them side by
// side; the fourth is the header's audit button. The site's own links move from page to page without a load, so the
// data layer keeps what was sent on the page before.
test('a press on a phone, an email, a quote or an audit link sends its key event, for a visitor who allowed analytics', async ({
  page,
}) => {
  const requests = await watchGoogle(page);

  await page.goto('/');
  await banner(page).getByRole('button', { name: 'Allow' }).click();
  await expect.poll(() => requests.length).toBe(1);
  const band = page.getByRole('region', { name: 'Request a quote' });

  await band.getByRole('link', { name: /^Call / }).click();
  await band.getByRole('link', { name: /@/ }).click();
  await band.getByRole('link', { name: 'Request a quote' }).click();
  await expect(page).toHaveURL(/\/quote$/);
  await page.getByRole('banner').getByRole('link', { name: 'Request a website audit' }).click();
  await expect(page).toHaveURL(/\/audit$/);

  expect(await keyEvents(page)).toEqual(['phone_call_click', 'email_click', 'quote_cta_click', 'audit_cta_click']);
});

// Five of the key events are a lead form the server accepted. The quote form stands for them all here: the event
// is the shell's (`LeadForm`), and a form names only which one. Cloudflare's test keys always pass.
test('a form that was sent and accepted sends its key event, once', async ({ page }) => {
  const requests = await watchGoogle(page);
  // An address of its own, from the documentation range: every form shares one rate limit per address.
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': `203.0.113.${randomInt(1, 255)}` });

  await page.goto('/quote');
  await banner(page).getByRole('button', { name: 'Allow' }).click();
  await expect.poll(() => requests.length).toBe(1);
  await page.getByLabel('First name').fill('E2E');
  await page.getByLabel('Last name').fill(`Key event ${Date.now()}`);
  await page.getByLabel('Email').fill('e2e-key-event@example.com');
  await page.getByLabel('How may we assist you?').fill('A booking page for my salon.');
  await expect(page.locator('input[name="turnstileToken"]')).toHaveValue(/.+/, { timeout: 20_000 });
  await page.getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByText('Thanks. We have your request and will be in touch soon.')).toBeVisible();

  expect(await keyEvents(page)).toEqual(['quote_request_submit']);
});

test('a visitor who refused sends no key event: there is no tag to hand one to', async ({ page }) => {
  const requests = await watchGoogle(page);

  await page.goto('/');
  await banner(page).getByRole('button', { name: 'No thanks' }).click();
  await expect(banner(page)).toBeHidden();
  const band = page.getByRole('region', { name: 'Request a quote' });
  await band.getByRole('link', { name: /^Call / }).click();
  await band.getByRole('link', { name: 'Request a quote' }).click();
  await expect(page).toHaveURL(/\/quote$/);

  expect({ events: await keyEvents(page), requests }).toEqual({ events: undefined, requests: [] });
});

test('Cookie settings in the footer takes a yes back: the page loads again without the tag or its cookies', async ({
  page,
}) => {
  const requests = await watchGoogle(page);
  const id = measurementId();

  await page.goto('/');
  await banner(page).getByRole('button', { name: 'Allow' }).click();
  await expect.poll(() => requests.length).toBe(1);
  // The stand-in tag sets no cookie; this is the one the real tag would have set.
  await page.evaluate(() => {
    document.cookie = '_ga=GA1.1.1.2; Path=/';
  });

  await page.getByRole('contentinfo').getByRole('button', { name: 'Cookie settings' }).click();
  await expect(banner(page)).toBeFocused();
  // A no on a page that has the tag loads the page again: nothing else unloads a script.
  const loadedAgain = page.waitForEvent('load');
  await banner(page).getByRole('button', { name: 'No thanks' }).click();
  await loadedAgain;
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(banner(page)).toBeHidden();

  expect({
    tag: await page.evaluate(() => typeof Reflect.get(globalThis, 'gtag')),
    switchedOff: await page.evaluate((flag) => Reflect.get(globalThis, flag) as unknown, `ga-disable-${id}`),
    cookies: await analyticsCookies(page),
    requests: requests.length,
  }).toEqual({ tag: 'undefined', switchedOff: true, cookies: [], requests: 1 });

  // The next page brings no tag either.
  await page.goto('/services');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(requests.length).toBe(1);
});

test('Escape puts a reopened question away and hands the focus back, leaving the answer', async ({ page }) => {
  await watchGoogle(page);
  await page.goto('/');
  await banner(page).getByRole('button', { name: 'No thanks' }).click();
  const settings = page.getByRole('contentinfo').getByRole('button', { name: 'Cookie settings' });

  await settings.click();
  await expect(banner(page)).toBeFocused();
  await page.keyboard.press('Escape');

  await expect(banner(page)).toBeHidden();
  await expect(settings).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('analytics-consent'))).toBe('denied');
});

test('the question is the first stop after the skip link for a keyboard user', async ({ page }) => {
  await watchGoogle(page);
  await page.goto('/');
  await expect(banner(page)).toBeVisible();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(banner(page).getByRole('link', { name: 'Privacy policy' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(banner(page).getByRole('button', { name: 'No thanks' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(banner(page).getByRole('button', { name: 'Allow' })).toBeFocused();
});

/** Everything the page would hydrate with: without it the page stays as the server and its inline scripts left it. */
const APP_SCRIPTS = '**/_next/static/chunks/**';

// The question arriving after hydration was the last thing drawn on every
// page and, on a short one, the largest (the Largest Contentful Paint of
// `/contact`). The server sends it now, so it is in the first paint.
test.describe('before the page has hydrated', () => {
  test('a first visit already has the question', async ({ page }) => {
    await page.route(APP_SCRIPTS, (route) => route.abort());
    await page.goto('/contact');

    await expect(banner(page)).toBeVisible();
  });

  test.describe('for a visitor who answered', () => {
    test.use({
      storageState: async ({ baseURL }, provide) => {
        await provide({
          cookies: [],
          origins: [{ origin: baseURL ?? '', localStorage: [{ name: 'analytics-consent', value: 'denied' }] }],
        });
      },
    });

    // In the server's HTML all the same, and hidden by the script that follows it.
    test('the question is on the page and never shown', async ({ page }) => {
      await page.route(APP_SCRIPTS, (route) => route.abort());
      await page.goto('/contact');

      await expect(page.locator('[data-consent-banner]')).toHaveCount(1);
      await expect(page.locator('[data-consent-banner]')).toBeHidden();
    });

    test('the question is gone once the page has hydrated', async ({ page }) => {
      await page.goto('/contact');

      await expect(page.locator('[data-consent-banner]')).toHaveCount(0);
    });
  });

  test.describe('where scripts do not run', () => {
    test.use({ javaScriptEnabled: false });

    // Its buttons would do nothing there, and nothing loads without a yes.
    test('the question is not shown', async ({ page }) => {
      await page.goto('/contact');

      await expect(page.locator('[data-consent-banner]')).toHaveCount(1);
      await expect(page.locator('[data-consent-banner]')).toBeHidden();
    });
  });
});

const SCREENS = [
  { name: 'a phone', viewport: { width: 390, height: 844 } },
  { name: 'a tablet held upright', viewport: { width: 834, height: 1112 } },
  { name: 'a laptop', viewport: { width: 1280, height: 720 } },
];

for (const { name, viewport } of SCREENS) {
  test.describe(`on ${name}`, () => {
    test.use({ viewport });

    test('axe finds no WCAG 2.2 AA violations with the question showing', async ({ page }) => {
      await watchGoogle(page);
      await page.goto('/');
      await expect(banner(page)).toBeVisible();

      const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

      expect(violations.map(({ id, nodes }) => `${id} (${nodes.length})`)).toEqual([]);
    });

    // Below lg the Call / Get-audit bar is fixed to the foot of the screen and
    // every page keeps it: the question sits on top of it, never over it, and
    // never over the header's phone link.
    test('the question covers neither the action bar nor the header', async ({ page }) => {
      await watchGoogle(page);
      await page.goto('/');
      await expect(banner(page)).toBeVisible();

      const boxes = await page.evaluate(() => {
        const box = (selector: string): DOMRect | undefined =>
          document.querySelector(selector)?.getBoundingClientRect();
        const question = box('[data-consent-banner]');
        const bar = box('nav[aria-label="Quick actions"]');
        const header = box('header');

        return {
          questionTop: question?.top ?? 0,
          questionBottom: question?.bottom ?? Infinity,
          // Hidden from lg up, when its box has no height: the foot of the screen is the limit then.
          barTop: bar && bar.height > 0 ? bar.top : globalThis.innerHeight,
          headerBottom: header?.bottom ?? Infinity,
        };
      });

      // The bar's hairline is the one pixel the two share.
      expect({
        clearOfBar: boxes.questionBottom <= boxes.barTop + 1,
        clearOfHeader: boxes.questionTop >= boxes.headerBottom,
      }).toEqual({ clearOfBar: true, clearOfHeader: true });
    });
  });
}
