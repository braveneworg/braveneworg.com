/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { randomBytes, randomInt } from 'node:crypto';

import AxeBuilder from '@axe-core/playwright';
import { type APIRequestContext, expect, type Page, test } from '@playwright/test';

import { adminToken } from './admin';

// This spec changes the audit capacity, which closes and opens the audit
// form for the whole site. It runs in a project of its own, after every other
// spec has finished (`playwright.config.ts`), one test at a time and in this
// order: each test starts from the limit the one before it left.
test.describe.configure({ mode: 'serial' });

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const POST_WITH_AUDIT_LINK = '/blog/why-your-website-loses-customers-on-a-phone';
const PHONE = { width: 390, height: 844 };
const PAID_AT = '2026-11-08T17:05:00.000Z';

interface Capacity {
  limit: number;
  heading: string;
  message: string;
  standing: string;
}

interface Stored {
  id: string;
  phone?: string | null;
  status?: string;
}

let api: APIRequestContext;
let auth: { Authorization: string };
let original: Capacity;
/** Everything the tests store, by collection, deleted when they are done. */
const created: { collection: 'audit-requests' | 'waitlist-entries'; id: string }[] = [];

const capacity = async (): Promise<Capacity> =>
  (await (await api.get('/api/globals/audit-capacity', { headers: auth })).json()) as Capacity;

const saveLimit = async (limit: number): Promise<void> => {
  const saved = await api.post('/api/globals/audit-capacity', { data: { limit }, headers: auth });

  expect(saved.ok()).toBe(true);
};

const stored = async (collection: 'audit-requests' | 'waitlist-entries', field: string, value: string) => {
  const response = await api.get(`/api/${collection}`, {
    params: { [`where[${field}][equals]`]: value },
    headers: auth,
  });

  return ((await response.json()) as { docs: Stored[] }).docs;
};

/** An audit request written straight into the admin, as the form and the webhook would have left it. */
const storeRequest = async (businessName: string, extra: object): Promise<{ id: string; payToken: string }> => {
  const payToken = randomBytes(32).toString('hex');
  const response = await api.post('/api/audit-requests', {
    data: {
      businessName,
      websiteUrl: 'https://e2e-capacity.example.com',
      contactName: 'E2E Capacity',
      email: 'e2e-capacity@example.com',
      phone: '(919) 555-0100',
      status: 'new',
      payment: { payToken },
      ...extra,
    },
    headers: auth,
  });

  expect(response.ok()).toBe(true);

  const { doc } = (await response.json()) as { doc: Stored };
  created.push({ collection: 'audit-requests', id: doc.id });

  return { id: doc.id, payToken };
};

const update = async (id: string, data: object): Promise<void> => {
  const response = await api.patch(`/api/audit-requests/${id}`, { data, headers: auth });

  expect(response.ok()).toBe(true);
};

/** A saved limit or status expires the cached standing; the page load after it shows the new state. */
const expectAuditPageToOffer = async (page: Page, form: 'Audit request' | 'Join the waitlist'): Promise<void> => {
  await expect(async () => {
    await page.goto('/audit');
    await expect(page.getByRole('form', { name: form })).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 30_000 });
};

/**
 * An address of this test's own, from the range reserved for documentation
 * (203.0.113.0/24). Every form on the site shares one rate limit per address,
 * five submissions in ten minutes, counted in the server's memory, and the
 * specs that ran before this one have spent part of the run's. `next start`
 * has no proxy in front of it, so the limiter keys on this header as given.
 */
const visitorAddress = (): string => `203.0.113.${randomInt(1, 255)}`;

const violationsOn = async (page: Page): Promise<string[]> => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

  return violations.map(({ id, nodes }) => `${id} (${nodes.length})`);
};

test.beforeAll(async ({ playwright, baseURL }) => {
  api = await playwright.request.newContext({ baseURL });
  auth = { Authorization: `JWT ${adminToken()}` };
  original = await capacity();
});

// The limit goes back to what it was whatever happened above, as `pricing.spec.ts` puts its price back.
test.afterAll(async () => {
  await saveLimit(original.limit);
  await Promise.all(created.map(({ collection, id }) => api.delete(`/api/${collection}/${id}`, { headers: auth })));
  await api.dispose();
});

// Each test submits as a visitor of its own, so none is refused for what another sent, on a retry included.
test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': visitorAddress() });
});

test('while a slot is free, a link to the audit page is only a link', async ({ page }) => {
  expect(original.standing).toMatch(/Audits are open\.$/);

  await page.goto('/');
  await page.getByRole('banner').getByRole('link', { name: 'Request a website audit' }).click();

  await expect(page).toHaveURL(/\/audit$/);
  await expect(page.getByRole('form', { name: 'Audit request' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

// Decision: while full, nothing new is stored. The page was loaded while a
// slot was free, so only the form's own fresh question can refuse it.
test('a form filled in before the last slot went is refused, stores nothing and offers the waitlist', async ({
  page,
}) => {
  const businessName = `E2E full ${Date.now()}`;

  await page.goto('/audit');
  await page.getByLabel('Business name').fill(businessName);
  await page.getByLabel('Website').fill('e2e-full.example.com');
  await page.getByLabel('Your name').fill('E2E Full');
  await page.getByLabel('Email').fill('e2e-full@example.com');
  await page.getByLabel('Phone').fill('(919) 555-0101');
  await expect(page.locator('input[name="turnstileToken"]').first()).toHaveValue(/.+/, { timeout: 20_000 });

  await saveLimit(0);
  await page.getByRole('button', { name: 'Request a website audit' }).click();

  const dialog = page.getByRole('dialog', { name: original.heading });

  await expect(page.getByRole('form', { name: 'Audit request' }).getByRole('alert')).toHaveText(original.message);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(original.message)).toBeVisible();
  await expect(dialog.getByLabel('Email')).toHaveValue('e2e-full@example.com');
  await expect(dialog.getByLabel('Phone')).toHaveValue('(919) 555-0101');
  expect(await stored('audit-requests', 'businessName', businessName)).toEqual([]);
});

// Decision: while full, every link to the audit page opens the waitlist
// modal instead, and the address in the browser stays where it was.
test('the header link, a link in a post and the sticky bar each open the waitlist where they are', async ({ page }) => {
  await expectAuditPageToOffer(page, 'Join the waitlist');
  const dialog = page.getByRole('dialog', { name: original.heading });

  await page.goto('/');
  await page.getByRole('banner').getByRole('link', { name: 'Request a website audit' }).click();
  await expect(dialog.getByRole('form', { name: 'Join the waitlist' })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  expect(await violationsOn(page)).toEqual([]);

  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();

  await page.goto(POST_WITH_AUDIT_LINK);
  await page.getByRole('main').getByRole('link', { name: 'Request a website audit' }).first().click();
  await expect(dialog.getByRole('form', { name: 'Join the waitlist' })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${POST_WITH_AUDIT_LINK}$`));

  await page.setViewportSize(PHONE);
  await page.goto('/services');
  await page.getByRole('navigation', { name: 'Quick actions' }).getByRole('link', { name: 'Get audit' }).click();
  await expect(dialog.getByRole('form', { name: 'Join the waitlist' })).toBeVisible();
  await expect(page).toHaveURL(/\/services$/);
});

// The modal's form is loaded when the modal first opens, with a Turnstile
// widget of its own; this is the path most visitors will take to the waitlist.
test('the modal takes a waitlist entry where the visitor is', async ({ page }) => {
  const email = `e2e-modal-${Date.now()}@example.com`;
  const dialog = page.getByRole('dialog', { name: original.heading });

  await page.goto('/services');
  await page.getByRole('banner').getByRole('link', { name: 'Request a website audit' }).click();
  await dialog.getByLabel('Email').fill(email);
  await expect(dialog.locator('input[name="turnstileToken"]')).toHaveValue(/.+/, { timeout: 20_000 });
  await dialog.getByRole('button', { name: 'Join the waitlist' }).click();

  await expect(dialog.getByRole('status')).toHaveText(
    `You’re on the waitlist. We’ll get in touch at ${email} when a slot opens.`
  );
  await expect(page).toHaveURL(/\/services$/);

  const entries = await stored('waitlist-entries', 'email', email);
  created.push(...entries.map(({ id }) => ({ collection: 'waitlist-entries' as const, id })));

  expect(entries).toEqual([expect.objectContaining({ status: 'waiting' })]);
});

// Decision: an entry is an email and an optional phone, kept in the admin.
// Chosen default: the same address left again updates its entry.
test('the audit page takes a waitlist entry in place of the form, one per address', async ({ page }) => {
  const email = `e2e-waitlist-${Date.now()}@example.com`;
  const join = async (phone?: string): Promise<void> => {
    await page.goto('/audit');
    await page.getByLabel('Email').fill(email);

    if (phone) {
      await page.getByLabel('Phone').fill(phone);
    }

    await expect(page.locator('input[name="turnstileToken"]')).toHaveValue(/.+/, { timeout: 20_000 });
    await page.getByRole('button', { name: 'Join the waitlist' }).click();
    await expect(page.getByRole('status')).toHaveText(
      `You’re on the waitlist. We’ll get in touch at ${email} when a slot opens.`
    );
  };

  await page.goto('/audit');
  await expect(page.getByRole('heading', { level: 2, name: original.heading })).toBeVisible();
  await expect(page.getByText(original.message)).toBeVisible();
  await expect(page.getByRole('form', { name: 'Audit request' })).toHaveCount(0);
  expect(await violationsOn(page)).toEqual([]);

  await join();
  const first = await stored('waitlist-entries', 'email', email);
  created.push(...first.map(({ id }) => ({ collection: 'waitlist-entries' as const, id })));

  expect(first).toEqual([expect.objectContaining({ status: 'waiting' })]);
  expect(first[0]?.phone ?? null).toBeNull();

  await join('(919) 555-0102');

  expect(await stored('waitlist-entries', 'email', email)).toEqual([
    expect.objectContaining({ id: first[0]?.id, phone: '(919) 555-0102', status: 'waiting' }),
  ]);
});

// Decision: while full, the pay step refuses too: no fee is taken for an
// audit there is no slot for, and the requester is offered the waitlist.
test('the pay step takes no fee for an unpaid request and offers the waitlist', async ({ page }) => {
  const { payToken } = await storeRequest(`E2E unpaid ${Date.now()}`, {});

  await page.goto(`/audit/pay/${payToken}`);

  await expect(page.getByRole('heading', { level: 1, name: 'Pay for your website audit' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: original.heading })).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveValue('e2e-capacity@example.com');
  await expect(page.getByLabel('Phone')).toHaveValue('(919) 555-0100');
  await expect(page.locator('iframe[src*="stripe"]')).toHaveCount(0);
  expect(await violationsOn(page)).toEqual([]);
});

// Decisions: a slot is held by a Paid Audit whose status is New or Contacted;
// Audit sent frees it; an unpaid request holds none, whatever its status.
test('a paid audit holds a slot until its audit is sent, and an unpaid request never does', async ({ page }) => {
  await saveLimit(1);
  await expectAuditPageToOffer(page, 'Audit request');

  // An owner's save of an unpaid request writes an empty payment date; it must not count as paid.
  const unpaid = await storeRequest(`E2E unpaid lead ${Date.now()}`, {});
  await update(unpaid.id, { status: 'contacted', payment: { paidAt: null } });
  expect((await capacity()).standing).toBe('0 of 1 slot taken. Audits are open.');

  const paid = await storeRequest(`E2E paid ${Date.now()}`, {});
  await update(paid.id, { payment: { paidAt: PAID_AT, amount: 250 } });
  expect((await capacity()).standing).toBe('1 of 1 slot taken. Audits are full.');
  await expectAuditPageToOffer(page, 'Join the waitlist');

  await update(paid.id, { status: 'audit-sent' });
  expect((await capacity()).standing).toBe('0 of 1 slot taken. Audits are open.');
  await expectAuditPageToOffer(page, 'Audit request');
});
