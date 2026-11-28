/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import { render, screen } from '@testing-library/react';

import { AuditCheckout } from '@/components/forms/audit-checkout';
import { auditCheckoutSettings } from '@/lib/audit-checkout-settings';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';

import AuditPayPage, { metadata } from './page';

vi.mock('next/server', () => ({ connection: vi.fn(async () => undefined) }));
vi.mock('@/lib/audit-checkout-settings', () => ({ auditCheckoutSettings: vi.fn() }));
vi.mock('@/lib/services/AuditPaymentService', () => ({ AuditPaymentService: { bill: vi.fn() } }));
vi.mock('@/components/forms/audit-checkout', () => ({ AuditCheckout: vi.fn(() => <div data-testid="checkout" />) }));

const TOKEN = 'b'.repeat(64);
const BILL = {
  businessName: 'North Carolina Pro Services',
  websiteUrl: 'https://ncpsweb.com',
  requester: { email: 'pat@example.com' },
  amount: 250,
};

const propsFor = (token: string): PageProps<'/audit/pay/[token]'> =>
  ({ params: Promise.resolve({ token }), searchParams: Promise.resolve({}) }) as PageProps<'/audit/pay/[token]'>;

describe('Audit pay page', () => {
  beforeEach(() => {
    vi.mocked(notFound).mockImplementation(() => {
      throw new Error('NEXT_NOT_FOUND');
    });
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
    vi.mocked(headers).mockResolvedValue(new Headers({ 'x-nonce': 'n0nce' }));
    vi.mocked(auditCheckoutSettings).mockResolvedValue({ publishableKey: 'pk_test_placeholder', amount: 250 });
    vi.mocked(AuditPaymentService.bill).mockResolvedValue(BILL);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // Decision: while full, the pay step refuses and offers the waitlist. The
  // page never decides "full" itself: it is Stripe's return URL, so Checkout
  // asks the server. The page only supplies what the waitlist form needs.
  it('hands Checkout what the waitlist form needs, starting from the requester’s own details', async () => {
    vi.mocked(AuditPaymentService.bill).mockResolvedValue({
      ...BILL,
      requester: { email: 'pat@example.com', phone: '(919) 555-0100' },
    });

    render(await AuditPayPage(propsFor(TOKEN)));

    expect(vi.mocked(AuditCheckout).mock.calls[0]?.[0].whenFull).toEqual({
      turnstileSiteKey: '1x00000000000000000000AA',
      nonce: 'n0nce',
      prefill: { email: 'pat@example.com', phone: '(919) 555-0100' },
    });
  });

  it('leaves the phone out of the waitlist form for a request that gave none', async () => {
    render(await AuditPayPage(propsFor(TOKEN)));

    expect(vi.mocked(AuditCheckout).mock.calls[0]?.[0].whenFull.prefill).toEqual({ email: 'pat@example.com' });
  });

  it('names the request it is paying for', async () => {
    render(await AuditPayPage(propsFor(TOKEN)));

    expect([
      screen.getByRole('heading', { level: 1 }).textContent,
      screen.getByText('North Carolina Pro Services · https://ncpsweb.com').tagName,
    ]).toEqual(['Pay for your website audit', 'P']);
  });

  it('asks for the bill of the request behind the token', async () => {
    await AuditPayPage(propsFor(TOKEN));

    expect(AuditPaymentService.bill).toHaveBeenCalledWith(TOKEN);
  });

  it('renders Checkout inline for the token, with the Stripe key and the amount owed', async () => {
    render(await AuditPayPage(propsFor(TOKEN)));

    expect(vi.mocked(AuditCheckout).mock.calls[0]?.[0]).toMatchObject({
      payToken: TOKEN,
      publishableKey: 'pk_test_placeholder',
      amount: 250,
    });
  });

  // Decision: the discount was fixed when the request was stored, so the pay
  // page shows the amount owed and names the code. The amount is the bill's:
  // the page works out no price of its own.
  it('shows the amount owed and the code for a request stored with a promo code', async () => {
    vi.mocked(AuditPaymentService.bill).mockResolvedValue({
      ...BILL,
      promo: { code: 'EAKWTMC', percent: 33 },
      amount: 167.5,
    });

    render(await AuditPayPage(propsFor(TOKEN)));

    expect({
      amount: vi.mocked(AuditCheckout).mock.calls[0]?.[0].amount,
      line: screen.getByText('Promo code EAKWTMC: 33% off').tagName,
    }).toEqual({ amount: 167.5, line: 'P' });
  });

  it('404s on anything that is not a pay token, before reading the database', async () => {
    await expect(AuditPayPage(propsFor('672f1a2b3c4d5e6f7a8b9c0d'))).rejects.toThrow('NEXT_NOT_FOUND');

    expect(AuditPaymentService.bill).not.toHaveBeenCalled();
  });

  it('404s on a token no request carries', async () => {
    vi.mocked(AuditPaymentService.bill).mockResolvedValue(null);

    await expect(AuditPayPage(propsFor(TOKEN))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('explains when payment is not available instead of showing a broken form', async () => {
    vi.mocked(auditCheckoutSettings).mockResolvedValue(undefined);

    render(await AuditPayPage(propsFor(TOKEN)));

    expect(screen.getByRole('alert')).toHaveTextContent('Payment is unavailable right now. Please call us.');
  });

  // A bill without an amount is an audit price that cannot be charged.
  it('explains the same way when the bill states no amount, and renders no Checkout', async () => {
    vi.mocked(AuditPaymentService.bill).mockResolvedValue({
      businessName: BILL.businessName,
      websiteUrl: BILL.websiteUrl,
      requester: BILL.requester,
    });

    render(await AuditPayPage(propsFor(TOKEN)));

    expect({
      alert: screen.getByRole('alert').textContent,
      checkout: vi.mocked(AuditCheckout).mock.calls.length,
    }).toEqual({ alert: 'Payment is unavailable right now. Please call us.', checkout: 0 });
  });

  // Payload reads the clock when it initialises, which Cache Components refuses
  // during the fallback-shell prerender of an unknown token.
  it('renders only at request time', async () => {
    await AuditPayPage(propsFor(TOKEN));

    expect(connection).toHaveBeenCalledOnce();
  });

  it('keeps the pay pages out of search engines and out of the title template', () => {
    expect(metadata).toMatchObject({
      title: 'Pay for your website audit',
      robots: { index: false, follow: false },
    });
  });
});
