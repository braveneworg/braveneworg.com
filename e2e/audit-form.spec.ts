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
  await page.getByRole('button', { name: 'Get a free website audit' }).click();

  await expect(page.getByRole('status')).toHaveText(
    "Thanks. We'll send a recorded video of your site within 2 business days."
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
    }),
  ]);
});
