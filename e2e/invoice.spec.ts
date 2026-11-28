/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { randomInt } from 'node:crypto';

import AxeBuilder from '@axe-core/playwright';
import { type APIRequestContext, type Browser, expect, type Page, test } from '@playwright/test';

import { adminToken } from './admin';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** A browser user agent: Next streams metadata to anything else, and a 404 then answers 200. */
const BROWSER = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/130.0 Safari/537.36' };

/**
 * An address of its own for each test, from the documentation range. The pay
 * button and the promo Apply are rate-limited per address, and `next start`
 * has no proxy in front of it, so the limiters key on this header as given.
 */
const visitorAddress = (): string => `203.0.113.${randomInt(1, 255)}`;

interface StoredDocument {
  id: string;
  number: string;
  token: string;
  status: string;
}

const asAdmin = (): { Authorization: string } => ({ Authorization: `JWT ${adminToken()}` });

/** Hours no cost below is a multiple of, so the page can be searched for them. */
const TIME_SPENT = 7.25;

/** A draft stored through the API, as the admin's own Save stores one. */
const createDraft = async (
  request: APIRequestContext,
  collection: 'invoices' | 'estimates',
  clientName: string,
  extra: object = {}
): Promise<StoredDocument> => {
  const response = await request.post(`/api/${collection}`, {
    headers: asAdmin(),
    data: {
      clientName,
      clientEmail: 'e2e-client@example.com',
      lineItems: [
        { description: 'Launch Site, deposit', amount: 1200, timeSpent: TIME_SPENT },
        { description: 'Online booking', amount: 375.5 },
      ],
      ...extra,
    },
  });

  expect(response.status()).toBe(201);

  return ((await response.json()) as { doc: StoredDocument }).doc;
};

const read = async (
  request: APIRequestContext,
  collection: 'invoices' | 'estimates',
  id: string
): Promise<Record<string, unknown>> =>
  (await (await request.get(`/api/${collection}/${id}?depth=0`, { headers: asAdmin() })).json()) as Record<
    string,
    unknown
  >;

/** A page signed in to the admin: the run's one token, as the cookie Payload reads. */
const adminPage = async (browser: Browser, baseURL: string | undefined): Promise<Page> => {
  const context = await browser.newContext({ baseURL });

  await context.addCookies([{ name: 'payload-token', value: adminToken(), url: baseURL ?? '' }]);

  return context.newPage();
};

/** Sends a draft from its own screen in the admin, answering the question the panel asks first. */
const send = async (
  admin: Page,
  collection: 'invoices' | 'estimates',
  { id, number }: StoredDocument
): Promise<void> => {
  await admin.goto(`/admin/collections/${collection}/${id}`);
  await admin.getByRole('button', { name: 'Send…' }).click();
  await expect(admin.getByText(`Send ${number} to e2e-client@example.com?`, { exact: false })).toBeVisible();
  await admin.getByRole('button', { name: 'Send it' }).click();
  // Sent either way. Without a Resend key, as in CI, the panel says the email failed and offers Send again.
  await expect(
    admin.getByText(`${number} was sent to`).or(admin.getByText(`${number} is sent and its page is live`))
  ).toBeVisible();
  await expect(admin.getByRole('button', { name: 'Send again…' })).toBeVisible();
};

// Each test presses the pay button or Apply as a visitor of its own, so none is refused for what another sent.
test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': visitorAddress() });
});

// The collections are closed to the public: a client reads a document on the site's own page, through its token.
test('a visitor can neither read nor write invoices or estimates through the API', async ({ request }) => {
  const responses = await Promise.all([
    request.get('/api/invoices'),
    request.get('/api/estimates'),
    request.post('/api/invoices', { data: { clientName: 'Intruder', clientEmail: 'e2e@example.com' } }),
    request.post('/api/estimates', { data: { clientName: 'Intruder', clientEmail: 'e2e@example.com' } }),
    request.get('/api/document-numbers'),
  ]);

  expect(responses.map((response) => response.status())).toEqual([403, 403, 403, 403, 403]);
});

// The number, the token, the status and the payment are the site's to write. Field access refuses them from the
// admin and the API alike, so an admin's own request cannot mark an invoice paid or pick its number.
test('the API gives a draft its number and lets nobody set its status or its payment', async ({ request }) => {
  const draft = await createDraft(request, 'invoices', `E2E fields ${Date.now()}`, {
    number: 'INV-1',
    token: 'chosen',
    status: 'paid',
    payment: { method: 'cash', paidAt: '2026-01-01T12:00:00.000Z', amount: 1 },
  });
  const stored = await read(request, 'invoices', draft.id);

  expect({
    number: /^INV-\d{4,}$/.test(draft.number),
    token: /^[a-f0-9]{64}$/.test(draft.token),
    status: draft.status,
    payment: stored.payment,
  }).toEqual({ number: true, token: true, status: 'draft', payment: {} });
});

test('each new invoice takes the next number of its run', async ({ request }) => {
  const first = await createDraft(request, 'invoices', `E2E run ${Date.now()}`);
  const second = await createDraft(request, 'invoices', `E2E run ${Date.now()}`);
  const count = (number: string): number => Number(number.replace('INV-', ''));

  // Other tests take numbers at the same time: the run only ever moves on.
  expect(count(second.number)).toBeGreaterThan(count(first.number));
});

// A draft has no public page, and the invoice number is shown for the client to quote: it opens nothing.
test('a draft and an invoice number both answer 404 to a visitor', async ({ request }) => {
  const draft = await createDraft(request, 'invoices', `E2E draft ${Date.now()}`);
  const responses = await Promise.all([
    request.get(`/invoice/${draft.token}`, { headers: BROWSER }),
    request.get(`/invoice/${draft.number}`, { headers: BROWSER }),
    request.get(`/invoice/${draft.id}`, { headers: BROWSER }),
  ]);

  expect(responses.map((response) => response.status())).toEqual([404, 404, 404]);
});

test('an admin previews a draft as the client will see it, with nothing to pay with', async ({
  browser,
  baseURL,
  request,
}) => {
  const draft = await createDraft(request, 'invoices', `E2E preview ${Date.now()}`);
  const admin = await adminPage(browser, baseURL);

  await admin.goto(`/invoice/${draft.token}`);

  await expect(admin.getByRole('heading', { level: 1 })).toHaveText(`Invoice ${draft.number}`);
  await expect(admin.getByText('This is a preview.', { exact: false })).toBeVisible();
  await expect(admin.getByText('Draft preview')).toBeVisible();
  await expect(admin.getByRole('button', { name: /^Pay / })).toHaveCount(0);
  await admin.context().close();
});

test('an invoice travels from the admin to the client’s page, and is fixed once it is sent', async ({
  browser,
  baseURL,
  page,
  request,
}) => {
  const clientName = `E2E Client ${Date.now()}`;
  const draft = await createDraft(request, 'invoices', clientName);
  const admin = await adminPage(browser, baseURL);

  await send(admin, 'invoices', draft);

  // The client's page: the whole invoice, to the cent, and a button that says what it charges.
  await page.goto(`/invoice/${draft.token}`);
  expect(await page.title()).toContain(`Invoice ${draft.number} | `);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Invoice ${draft.number}`);
  await expect(page.getByRole('region', { name: 'Bill to' })).toContainText(clientName);
  await expect(page.getByRole('row', { name: 'Launch Site, deposit $1,200.00' })).toBeVisible();
  await expect(page.getByRole('row', { name: 'Total $1,575.50' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pay $1,575.50' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');

  // The business plan: no hourly work on this brand. The time spent is never served to the client, in any form.
  expect(await page.content()).not.toContain(String(TIME_SPENT));

  // Fixed once sent: the admin's own request to change it is ignored, field by field.
  const edit = await request.patch(`/api/invoices/${draft.id}`, {
    headers: asAdmin(),
    data: { clientName: 'Edited after sending', lineItems: [{ description: 'Cheaper', amount: 1 }], status: 'draft' },
  });
  const stored = await read(request, 'invoices', draft.id);

  expect({
    answered: edit.status(),
    clientName: stored.clientName,
    status: stored.status,
    total: stored.total,
  }).toEqual({
    answered: 200,
    clientName,
    status: 'sent',
    total: 1575.5,
  });

  // Only a draft is ever deleted.
  expect((await request.delete(`/api/invoices/${draft.id}`, { headers: asAdmin() })).status()).toBe(403);
  await admin.context().close();
});

test('a payment the owner records turns the invoice paid and stops its page asking for payment', async ({
  browser,
  baseURL,
  page,
  request,
}) => {
  const draft = await createDraft(request, 'invoices', `E2E Paid ${Date.now()}`);
  const admin = await adminPage(browser, baseURL);

  await send(admin, 'invoices', draft);
  await admin.getByRole('button', { name: 'Record a payment…' }).click();
  await admin.getByLabel('How it came').selectOption('bank-transfer');
  await admin.getByRole('button', { name: 'Record payment' }).click();
  await expect(admin.getByText(`${draft.number} is marked paid`)).toBeVisible();
  // A paid invoice cannot be cancelled: the panel offers nothing more.
  await expect(admin.getByText(`${draft.number} is paid. There is nothing more to do here.`)).toBeVisible();

  await page.goto(`/invoice/${draft.token}`);
  await expect(page.getByRole('status')).toHaveText(
    /^Paid in full: \$1,575\.50 on .+, by bank transfer\. Thank you\.$/
  );
  await expect(page.getByRole('button', { name: /^Pay / })).toHaveCount(0);
  await admin.context().close();
});

// Apply on the invoice page is the redemption itself: the code is fixed on the invoice and the field goes.
test('a client applies a promo code on the invoice page, once', async ({ browser, baseURL, page, request }) => {
  // The made-up 50% code of `e2e/promo-codes/codes.md`, and not the one `audit-form.spec.ts` redeems.
  const codes = await request.get('/api/promo-codes', {
    params: { 'where[code][like]': 'FF', 'where[active][equals]': 'true', sort: 'code', limit: '1' },
    headers: asAdmin(),
  });
  const [promo] = ((await codes.json()) as { docs: { code: string }[] }).docs;

  expect(promo?.code).toMatch(/^FF/);

  const draft = await createDraft(request, 'invoices', `E2E Promo ${Date.now()}`);
  const admin = await adminPage(browser, baseURL);

  await send(admin, 'invoices', draft);
  await page.goto(`/invoice/${draft.token}`);
  await page.getByLabel('Promo code (optional)').fill('NOTACODE');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByText('That code is not valid.')).toBeVisible();

  await page.getByLabel('Promo code (optional)').fill(promo?.code ?? '');
  await page.getByRole('button', { name: 'Apply' }).click();

  await expect(page.getByRole('row', { name: `Promo code ${promo?.code}, 50% off −$787.75` })).toBeVisible();
  await expect(page.getByRole('row', { name: 'Amount owed $787.75' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pay $787.75' })).toBeVisible();
  // One code at most: there is no field to enter another.
  await expect(page.getByLabel('Promo code (optional)')).toHaveCount(0);

  const stored = await read(request, 'invoices', draft.id);

  expect(stored.promo).toEqual({ code: promo?.code, percent: 50 });
  await admin.context().close();
});

test('a cancelled invoice says so on its page, and is duplicated under a new number', async ({
  browser,
  baseURL,
  page,
  request,
}) => {
  const draft = await createDraft(request, 'invoices', `E2E Cancel ${Date.now()}`);
  const admin = await adminPage(browser, baseURL);

  await send(admin, 'invoices', draft);
  await admin.getByRole('button', { name: 'Cancel…' }).click();
  await admin.getByRole('button', { name: 'Cancel it' }).click();
  await expect(admin.getByText(`${draft.number} is cancelled`)).toBeVisible();

  // Its page stays and says so, and nothing can be paid on it.
  await page.goto(`/invoice/${draft.token}`);
  await expect(page.getByRole('status')).toHaveText(/^This invoice was cancelled\./);
  await expect(page.getByRole('button', { name: /^Pay / })).toHaveCount(0);

  // The correction: a new draft with the same lines, under a number of its own.
  await admin.getByRole('button', { name: 'Duplicate as a new draft' }).click();
  await expect.poll(() => admin.url().endsWith(draft.id)).toBe(false);
  await expect(admin.getByRole('button', { name: 'Send…' })).toBeVisible();

  const copy = await read(request, 'invoices', admin.url().split('/').at(-1) ?? '');

  expect({ status: copy.status, total: copy.total, sameNumber: copy.number === draft.number }).toEqual({
    status: 'draft',
    total: 1575.5,
    sameNumber: false,
  });
  await admin.context().close();
});

test('an estimate is sent, read and turned into a draft invoice that names it', async ({
  browser,
  baseURL,
  page,
  request,
}) => {
  const clientName = `E2E Estimate ${Date.now()}`;
  const draft = await createDraft(request, 'estimates', clientName);
  const admin = await adminPage(browser, baseURL);

  expect(draft.number).toMatch(/^EST-\d{4,}$/);
  await send(admin, 'estimates', draft);

  // Never payable: no date due, nothing to pay with, and it says so.
  await page.goto(`/estimate/${draft.token}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Estimate ${draft.number}`);
  await expect(page.getByRole('row', { name: 'Estimated total $1,575.50' })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText(/^This is an estimate, not a bill: nothing is owed on it\./);
  await expect(page.getByRole('button', { name: /^Pay / })).toHaveCount(0);
  expect(await page.content()).not.toContain(String(TIME_SPENT));

  await admin.getByRole('button', { name: 'Make an invoice from it' }).click();
  await expect(admin).toHaveURL(/\/admin\/collections\/invoices\/[a-f0-9]{24}$/);

  const invoice = await read(request, 'invoices', admin.url().split('/').at(-1) ?? '');

  // The lines come with the time spent, which is the owner's record; the estimate stays as it was sent.
  expect({
    status: invoice.status,
    clientName: invoice.clientName,
    estimate: invoice.estimate,
    total: invoice.total,
    timeSpent: (invoice.lineItems as { timeSpent?: number }[])[0]?.timeSpent,
    estimateStatus: (await read(request, 'estimates', draft.id)).status,
  }).toEqual({
    status: 'draft',
    clientName,
    estimate: draft.id,
    total: 1575.5,
    timeSpent: TIME_SPENT,
    estimateStatus: 'sent',
  });
  await admin.context().close();
});

// Neither page is in the sitemap, so the walk in `a11y.spec.ts` never reaches them.
test('axe finds no WCAG 2.2 AA violations on an invoice page or an estimate page', async ({
  browser,
  baseURL,
  page,
  request,
}) => {
  const invoice = await createDraft(request, 'invoices', `E2E Axe ${Date.now()}`);
  const estimate = await createDraft(request, 'estimates', `E2E Axe ${Date.now()}`);
  const admin = await adminPage(browser, baseURL);
  const violations: string[] = [];

  await send(admin, 'invoices', invoice);
  await send(admin, 'estimates', estimate);

  for (const path of [`/invoice/${invoice.token}`, `/estimate/${estimate.token}`]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

    violations.push(...results.violations.map(({ id, nodes }) => `${path.split('/')[1]}: ${id} (${nodes.length})`));
  }

  expect(violations).toEqual([]);
  await admin.context().close();
});
