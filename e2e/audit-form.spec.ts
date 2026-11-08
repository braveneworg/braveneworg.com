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
    'Thanks, your request is in. Pay $250 to confirm it and we’ll send a recorded video of your site within 2 business days.'
  );
  await expect(page.getByRole('link', { name: 'Pay $250 to confirm' })).toHaveAttribute(
    'href',
    /^\/audit\/pay\/[a-f0-9]{64}$/
  );

  const token = await adminToken(request);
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
