/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import { render, screen } from '@testing-library/react';

import { InvoiceDetail } from '@/components/invoicing/invoice-detail';
import { isAdminSession } from '@/lib/admin-session';
import type { InvoiceView } from '@/lib/invoice-view';
import { DocumentPageService } from '@/lib/services/DocumentPageService';

import InvoicePage, { generateMetadata } from './page';

vi.mock('next/server', () => ({ connection: vi.fn(async () => undefined) }));
vi.mock('@/lib/admin-session', () => ({ isAdminSession: vi.fn() }));
vi.mock('@/lib/services/DocumentPageService', () => ({ DocumentPageService: { invoice: vi.fn() } }));
vi.mock('@/components/invoicing/invoice-detail', () => ({ InvoiceDetail: vi.fn(() => <div data-testid="invoice" />) }));

const TOKEN = 'a'.repeat(64);
const INVOICE: InvoiceView = {
  number: 'INV-1001',
  status: 'sent',
  from: {
    businessName: 'Brave New Org, LLC',
    ownerName: 'Pat Owner',
    phone: '(919) 555-0100',
    email: 'web@example.com',
  },
  clientName: 'Casey Client',
  lineItems: [{ key: 'line-1', description: 'Launch Site, deposit', amount: 1200 }],
  total: 1200,
  amountOwed: 1200,
  overdue: false,
  dateSent: '2026-11-22T20:00:00.000Z',
  dateDue: '2026-11-29T12:00:00.000Z',
};

const propsFor = (token: string): PageProps<'/invoice/[token]'> =>
  ({ params: Promise.resolve({ token }), searchParams: Promise.resolve({}) }) as PageProps<'/invoice/[token]'>;

const detailProps = (): Parameters<typeof InvoiceDetail>[0] | undefined => vi.mocked(InvoiceDetail).mock.calls[0]?.[0];

describe('Invoice page', () => {
  beforeEach(() => {
    vi.mocked(notFound).mockImplementation(() => {
      throw new Error('NEXT_NOT_FOUND');
    });
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
    vi.stubEnv('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY', 'pk_test_placeholder');
    vi.mocked(headers).mockResolvedValue(new Headers({ 'x-nonce': 'n0nce' }));
    vi.mocked(isAdminSession).mockResolvedValue(false);
    vi.mocked(DocumentPageService.invoice).mockResolvedValue({ invoice: INVOICE, standing: 'unpaid' });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('draws the invoice behind the token, with where its payment stands', async () => {
    render(await InvoicePage(propsFor(TOKEN)));

    expect({
      drawn: screen.getByTestId('invoice').tagName,
      asked: vi.mocked(DocumentPageService.invoice).mock.calls[0],
      invoice: detailProps()?.invoice,
      standing: detailProps()?.standing,
    }).toEqual({ drawn: 'DIV', asked: [TOKEN, { preview: false }], invoice: INVOICE, standing: 'unpaid' });
  });

  it('hands the pay panel the token, the publishable key, the Turnstile site key and the nonce', async () => {
    render(await InvoicePage(propsFor(TOKEN)));

    expect(detailProps()?.checkout).toEqual({
      token: TOKEN,
      publishableKey: 'pk_test_placeholder',
      turnstileSiteKey: '1x00000000000000000000AA',
      nonce: 'n0nce',
    });
  });

  // A page never fails for want of Stripe or Turnstile: the invoice says who to call instead.
  it.each(['NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_TURNSTILE_SITE_KEY'])(
    'hands over nothing to pay with when %s is not set',
    async (name) => {
      vi.stubEnv(name, '');

      render(await InvoicePage(propsFor(TOKEN)));

      expect(detailProps()?.checkout).toBeUndefined();
    }
  );

  // A draft has no public page; a signed-in admin is shown it as a preview.
  it('asks for a preview when the request is signed in to the admin', async () => {
    vi.mocked(isAdminSession).mockResolvedValue(true);

    render(await InvoicePage(propsFor(TOKEN)));

    expect(vi.mocked(DocumentPageService.invoice).mock.calls[0]).toEqual([TOKEN, { preview: true }]);
  });

  it('answers 404 for a token no invoice a visitor may read carries', async () => {
    vi.mocked(DocumentPageService.invoice).mockResolvedValue(null);

    await expect(InvoicePage(propsFor(TOKEN))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  // The invoice number is shown for the client to quote, and opens nothing.
  it.each(['INV-1001', '672f1a2b3c4d5e6f7a8b9c0d', 'a'.repeat(63)])(
    'answers 404 for %s, which is not a token, without touching the database',
    async (token) => {
      await expect(InvoicePage(propsFor(token))).rejects.toThrow('NEXT_NOT_FOUND');
      expect(vi.mocked(DocumentPageService.invoice).mock.calls.length).toBe(0);
    }
  );

  // Without this, Cache Components prerenders a shell for a token it does not have.
  it('renders only at request time', async () => {
    render(await InvoicePage(propsFor(TOKEN)));

    expect(connection).toHaveBeenCalled();
  });

  describe('metadata', () => {
    // The browser names a saved PDF after the page's title.
    it('titles the page by the invoice number', async () => {
      expect((await generateMetadata(propsFor(TOKEN))).title).toBe('Invoice INV-1001');
    });

    // Each page is one client's invoice; nothing here is for a crawler, whatever the site's switch says.
    it('keeps the page out of search', async () => {
      expect((await generateMetadata(propsFor(TOKEN))).robots).toEqual({ index: false, follow: false });
    });

    it('gives a wrong link a plain title and no number', async () => {
      vi.mocked(DocumentPageService.invoice).mockResolvedValue(null);

      expect(await generateMetadata(propsFor(TOKEN))).toEqual({
        title: 'Invoice',
        robots: { index: false, follow: false },
      });
    });
  });
});
