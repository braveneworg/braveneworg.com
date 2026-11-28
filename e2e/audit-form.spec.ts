/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, test } from '@playwright/test';

import { adminToken } from './admin';

// Runs with Cloudflare's published Turnstile test keys (site key
// 1x00000000000000000000AA, secret 1x0000000000000000000000000000000AA),
// which always pass, so the round trip needs no real captcha.
test('an audit request travels from the form into the admin', async ({ page, request }) => {
  const businessName = `E2E check ${Date.now()}`;

  await page.goto('/audit?utm_source=e2e');
  await page.getByLabel('Business name').fill(businessName);
  await page.getByLabel('Website').fill('e2e-check.example.com');
  await page.getByLabel('Your name').fill('E2E Check');
  await page.getByLabel('Email').fill('e2e@example.com');
  await expect(page.locator('input[name="turnstileToken"]')).toHaveValue(/.+/, { timeout: 20_000 });
  await page.getByRole('button', { name: 'Request a website audit' }).click();

  // The e2e environment sets a Stripe test publishable key, so the thank-you
  // asks for the payment and the pay button links to the request's pay page.
  await expect(page.getByRole('status')).toHaveText(
    'Thanks, your request is in. Pay $250 to confirm it and we’ll send a recorded video of your site within 2 business days. Pay on this page: we don’t email a link.'
  );
  await expect(page.getByRole('link', { name: 'Pay $250 to confirm' })).toHaveAttribute(
    'href',
    /^\/audit\/pay\/[a-f0-9]{64}$/
  );

  const token = adminToken();
  const response = await request.get('/api/audit-requests', {
    params: { 'where[businessName][equals]': businessName },
    headers: { Authorization: `JWT ${token}` },
  });
  const { docs } = (await response.json()) as { docs: unknown[] };

  expect(docs).toEqual([
    expect.objectContaining({
      businessName,
      websiteUrl: 'https://e2e-check.example.com',
      status: 'new',
      source: expect.objectContaining({ utm_source: 'e2e' }),
      payment: expect.objectContaining({ payToken: expect.stringMatching(/^[a-f0-9]{64}$/) }),
      paymentState: 'Unpaid',
    }),
  ]);
});

// The run is seeded with the made-up codes in `e2e/promo-codes/codes.md`, so
// the tiered one is known; its first redemption in an empty e2e database gets
// the first step, 33% off.
test('a promo code is applied, redeemed with the request and fixed on it', async ({ page, request }) => {
  const businessName = `E2E promo ${Date.now()}`;

  await page.goto('/audit');
  await page.getByLabel('Business name').fill(businessName);
  await page.getByLabel('Website').fill('e2e-promo.example.com');
  await page.getByLabel('Your name').fill('E2E Promo');
  await page.getByLabel('Email').fill('e2e-promo@example.com');

  await expect(page.getByRole('status')).toHaveText('$250 for the audit');
  await page.getByLabel('Promo code (optional)').fill('ea kwt mc');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status')).toHaveText(/^\$\d+(\.\d\d)? with EAKWTMC, \d+% off$/);
  await expect(page.getByRole('button', { name: 'Request one' })).toHaveCount(0);

  await expect(page.locator('input[name="turnstileToken"]')).toHaveValue(/.+/, { timeout: 20_000 });
  await page.getByRole('button', { name: 'Request a website audit' }).click();

  await expect(page.getByRole('status')).toHaveText(/^Thanks, your request is in\. Pay \$\d+(\.\d\d)? to confirm it/);
  const payHref = await page.getByRole('link', { name: /^Pay \$[\d.]+ to confirm$/ }).getAttribute('href');

  const token = adminToken();
  const response = await request.get('/api/audit-requests', {
    params: { 'where[businessName][equals]': businessName },
    headers: { Authorization: `JWT ${token}` },
  });
  const { docs } = (await response.json()) as { docs: { promo?: { code?: string; percent?: number } }[] };

  expect(docs).toEqual([
    expect.objectContaining({
      businessName,
      promo: expect.objectContaining({ code: 'EAKWTMC', percent: expect.any(Number), amount: expect.any(Number) }),
    }),
  ]);

  // The pay page names the code and the percent the request was stored with.
  await page.goto(payHref ?? '/audit');
  await expect(page.getByText(`Promo code EAKWTMC: ${docs[0]?.promo?.percent}% off`)).toBeVisible();
});

test('the request-a-code modal opens from the form and asks for an email', async ({ page }) => {
  await page.goto('/audit');

  await page.getByRole('button', { name: 'Request one' }).click();

  const dialog = page.getByRole('dialog', { name: 'Request a promo code' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Email')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Email me a code' })).toBeVisible();
});
