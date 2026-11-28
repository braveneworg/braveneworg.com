/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { startInvoiceCheckout } from '@/lib/actions/invoice-payment';

import { InvoicePayment } from './invoice-payment';

vi.mock('@/lib/actions/invoice-payment', () => ({ startInvoiceCheckout: vi.fn() }));
// The widget is the shell's; `lead-form.spec.tsx` holds what the shell does with it.
vi.mock('@/components/forms/turnstile', () => ({ Turnstile: () => null }));
vi.mock('./invoice-promo-code', () => ({
  InvoicePromoCode: ({ token }: { token: string }) => <div data-testid="promo-code" data-token={token} />,
}));
vi.mock('./invoice-checkout', () => ({
  InvoiceCheckout: ({
    token,
    publishableKey,
    initial,
    onStarted,
  }: {
    token: string;
    publishableKey: string;
    initial?: object;
    onStarted?: () => void;
  }) => (
    <div data-testid="checkout" data-token={token} data-key={publishableKey} data-initial={JSON.stringify(initial)}>
      <button type="button" onClick={onStarted}>
        a payment form is up
      </button>
    </div>
  ),
}));

const TOKEN = 'a'.repeat(64);
const CHECKOUT = { kind: 'checkout', clientSecret: 'cs_secret' } as const;

const renderPayment = (takesPromoCode = true): ReturnType<typeof userEvent.setup> => {
  render(
    <InvoicePayment
      token={TOKEN}
      number="INV-1001"
      amountOwed={1260.4}
      takesPromoCode={takesPromoCode}
      publishableKey="pk_test_placeholder"
      turnstileSiteKey="1x00000000000000000000AA"
      nonce="nonce-1"
    />
  );

  return userEvent.setup();
};

const pay = (user: ReturnType<typeof userEvent.setup>): Promise<void> =>
  user.click(screen.getByRole('button', { name: 'Pay $1,260.40' }));

describe('InvoicePayment', () => {
  beforeEach(() => {
    vi.mocked(startInvoiceCheckout).mockResolvedValue({ success: true, payment: CHECKOUT });
  });

  it('is a form named for the invoice, with one button that says what it charges', () => {
    renderPayment();

    expect(
      [...screen.getByRole('form', { name: 'Pay invoice INV-1001' }).querySelectorAll('button')].map(
        ({ textContent, type }) => [textContent, type]
      )
    ).toEqual([['Pay $1,260.40', 'submit']]);
  });

  it('posts the invoice’s token to the pay action, and asks the visitor for nothing', async () => {
    const user = renderPayment();

    await pay(user);

    const posted = vi.mocked(startInvoiceCheckout).mock.calls[0]?.[1];

    expect({ token: posted?.get('token'), asked: screen.queryAllByRole('textbox').length }).toEqual({
      token: TOKEN,
      asked: 0,
    });
  });

  // Where the owner placed a promo code, or the client has entered one, there is no code field at all.
  it('offers the promo code field only while the invoice takes a code', () => {
    renderPayment(false);

    expect(screen.queryByTestId('promo-code')).toBeNull();
  });

  it('offers the promo code field, for this invoice, above the pay button', () => {
    renderPayment();

    const promo = screen.getByTestId('promo-code');
    const form = screen.getByRole('form', { name: 'Pay invoice INV-1001' });

    expect({
      token: promo.dataset.token,
      before: Boolean(promo.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING),
    }).toEqual({ token: TOKEN, before: true });
  });

  it('puts the payment form in place of the pay button once the action answers', async () => {
    const user = renderPayment();

    await pay(user);

    const checkout = await screen.findByTestId('checkout');

    expect({
      token: checkout.dataset.token,
      key: checkout.dataset.key,
      initial: checkout.dataset.initial,
      button: screen.queryByRole('button', { name: 'Pay $1,260.40' }),
    }).toEqual({ token: TOKEN, key: 'pk_test_placeholder', initial: JSON.stringify(CHECKOUT), button: null });
  });

  // A code applied now would change what the open card form charges.
  it('takes the promo code field away once a payment form is on the screen', async () => {
    const user = renderPayment();

    await pay(user);
    await user.click(await screen.findByRole('button', { name: 'a payment form is up' }));

    expect(screen.queryByTestId('promo-code')).toBeNull();
  });
});
