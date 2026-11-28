/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { randomInt } from 'node:crypto';

import { expect, test } from '@playwright/test';

import { adminToken } from './admin';

/**
 * An address of its own for each test, from the documentation range. Every
 * form shares one rate limit per address, and `next start` has no proxy in
 * front of it, so the limiter keys on this header as given.
 */
const visitorAddress = (): string => `203.0.113.${randomInt(1, 255)}`;

/** `count` words, each one letter, a space between them. */
const words = (count: number): string => Array.from({ length: count }, () => 'w').join(' ');

// Each test submits as a visitor of its own, so none is refused for what another sent, on a retry included.
test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': visitorAddress() });
});

// The quote band stands under the packages on the home page and on the Services page, and is the way to the form:
// the quote page is in neither the header nor the footer.
for (const path of ['/', '/services']) {
  test(`the quote band on ${path} leads to the quote form, the phone and the public email`, async ({ page }) => {
    await page.goto(path);

    const band = page.getByRole('region', { name: 'Request a quote' });

    await expect(band.getByRole('link', { name: /^Call / })).toHaveAttribute('href', /^tel:\+1\d{10}$/);
    await expect(band.getByRole('link', { name: /@/ })).toHaveAttribute('href', /^mailto:.+@.+$/);

    await band.getByRole('link', { name: 'Request a quote' }).click();

    await expect(page).toHaveURL(/\/quote$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Request a quote');
  });
}

// The band is flush under the packages' paper band: no white between them. On Services the add-ons, which the route
// draws after the packages, follow the band.
for (const path of ['/', '/services']) {
  test(`the quote band on ${path} starts where the packages end`, async ({ page }) => {
    await page.goto(path);

    const above = await page.getByRole('region', { name: 'Request a quote' }).evaluate((band) => {
      const packages = band.previousElementSibling;

      return {
        paper: packages?.classList.contains('bg-paper') ?? false,
        gap: packages ? band.getBoundingClientRect().top - packages.getBoundingClientRect().bottom : Number.NaN,
      };
    });

    expect(above).toEqual({ paper: true, gap: 0 });
  });
}

// Runs with Cloudflare's published Turnstile test keys, which always pass, so the round trip needs no real captcha.
test('a quote request travels from the form into the admin', async ({ page, request }) => {
  const lastName = `Check ${Date.now()}`;

  await page.goto('/quote?utm_source=e2e');
  await page.getByLabel('First name').fill('E2E');
  await page.getByLabel('Last name').fill(lastName);
  await page.getByLabel('Email').fill('e2e-quote@example.com');
  await page.getByLabel('Existing website (optional)').fill('e2e-quote.example.com');
  await page.getByLabel('How may we assist you?').fill('A booking page for my salon,\nwith online payments.');
  await expect(page.getByText('9 of 1,500 words')).toBeVisible();
  await expect(page.locator('input[name="turnstileToken"]')).toHaveValue(/.+/, { timeout: 20_000 });
  await page.getByRole('button', { name: 'Send request' }).click();

  await expect(page.getByText('Thanks. We have your request and will be in touch soon.')).toBeVisible();

  const response = await request.get('/api/quote-requests', {
    params: { 'where[lastName][equals]': lastName },
    headers: { Authorization: `JWT ${adminToken()}` },
  });
  const { docs } = (await response.json()) as { docs: unknown[] };

  expect(docs).toEqual([
    expect.objectContaining({
      firstName: 'E2E',
      lastName,
      fullName: `E2E ${lastName}`,
      email: 'e2e-quote@example.com',
      website: 'https://e2e-quote.example.com',
      message: 'A booking page for my salon,\nwith online payments.',
      status: 'new',
      source: expect.objectContaining({ utm_source: 'e2e' }),
    }),
  ]);
});

// The collection is closed to the public: only the form's action writes to it, and only an admin reads it.
test('a visitor can neither read nor write quote requests through the API', async ({ request }) => {
  const [read, write] = await Promise.all([
    request.get('/api/quote-requests'),
    request.post('/api/quote-requests', {
      data: { firstName: 'E2E', lastName: 'Intruder', email: 'e2e@example.com', message: 'Let me in.' },
    }),
  ]);

  expect([read.status(), write.status()]).toEqual([403, 403]);
});

// A message past the limit is never cut short: the count says so, and the form refuses to send it.
test('a message past 1,500 words is kept whole and refused in the browser', async ({ page }) => {
  await page.goto('/quote');
  await page.getByLabel('First name').fill('E2E');
  await page.getByLabel('Last name').fill('Wordy');
  await page.getByLabel('Email').fill('e2e-wordy@example.com');
  await page.getByLabel('How may we assist you?').fill(words(1501));

  await expect(page.getByText('1,501 of 1,500 words')).toBeVisible();
  await page.getByRole('button', { name: 'Send request' }).click();

  await expect(page.getByText('Shorten this to 1,500 words or fewer.')).toBeVisible();
  await expect(page.getByLabel('How may we assist you?')).toHaveValue(words(1501));
  await expect(page.getByRole('form', { name: 'Request a quote' })).toBeVisible();
});
