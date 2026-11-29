/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { useRouter } from 'next/navigation';

import { act, render, screen } from '@testing-library/react';

import { invoicePaymentState } from '@/lib/actions/invoice-payment';
import type { InvoicePaymentState } from '@/lib/invoicing';

import { InvoiceCheckout } from './invoice-checkout';

vi.mock('next/navigation', () => ({ useRouter: vi.fn() }));
vi.mock('@/lib/actions/invoice-payment', () => ({ invoicePaymentState: vi.fn() }));
// Only the entry point without the import side effect is replaced; see `stripe-loader.ts`.
vi.mock('@stripe/stripe-js/pure', () => ({ loadStripe: vi.fn(async () => ({})) }));

interface ProviderOptions {
  fetchClientSecret: () => Promise<string>;
  onComplete?: () => void;
}

const providerOptions: ProviderOptions[] = [];

vi.mock('@stripe/react-stripe-js', () => ({
  EmbeddedCheckoutProvider: ({ options, children }: { options: ProviderOptions; children: React.ReactNode }) => {
    providerOptions.push(options);
    return <div data-testid="provider">{children}</div>;
  },
  EmbeddedCheckout: () => <div data-testid="embedded-checkout" />,
}));

const TOKEN = 'a'.repeat(64);
const CHECKOUT: InvoicePaymentState = { kind: 'checkout', clientSecret: 'cs_secret' };
const refresh = vi.fn();

// A server action answers on a later tick, after the confirming status has been shown.
const onALaterTick = <T,>(value: T): Promise<T> =>
  new Promise((resolve) => {
    setTimeout(() => resolve(value), 0);
  });

const renderCheckout = (initial?: InvoicePaymentState, onStarted = vi.fn()): typeof onStarted => {
  render(
    <InvoiceCheckout token={TOKEN} publishableKey="pk_test_placeholder" initial={initial} onStarted={onStarted} />
  );

  return onStarted;
};

/** Stripe says Checkout is complete. */
const complete = async (): Promise<void> => {
  await act(async () => providerOptions.at(-1)?.onComplete?.());
};

describe('InvoiceCheckout', () => {
  beforeEach(() => {
    providerOptions.length = 0;
    vi.mocked(useRouter).mockReturnValue({ refresh } as unknown as ReturnType<typeof useRouter>);
    vi.mocked(invoicePaymentState).mockImplementation(() => onALaterTick({ kind: 'paid' }));
  });

  it('adds no Stripe script to the page by being imported', () => {
    expect([...document.querySelectorAll('script')].filter(({ src }) => src.includes('stripe'))).toEqual([]);
  });

  it('shows Stripe’s payment form for the session it is handed', async () => {
    renderCheckout(CHECKOUT);

    expect({
      form: screen.getByTestId('embedded-checkout').tagName,
      secret: await providerOptions[0]?.fetchClientSecret(),
    }).toEqual({ form: 'DIV', secret: 'cs_secret' });
  });

  // The promo code field goes once a card form is on the screen: the code would change what the form charges.
  it('says so once, when a payment form is on the screen', () => {
    expect(renderCheckout(CHECKOUT).mock.calls.length).toBe(1);
  });

  it('does not say a payment form is up when there is none', () => {
    expect(renderCheckout({ kind: 'paid' }).mock.calls.length).toBe(0);
  });

  it.each([
    [{ kind: 'paid' }, 'Paid. Thank you. Your receipt is on its way by email.'],
    [{ kind: 'processing' }, 'Your payment is on its way. We’ll email your receipt as soon as it is confirmed.'],
  ] as const)('says where the payment stands when there is nothing to pay: $kind', (initial, words) => {
    renderCheckout(initial);

    expect(screen.getByText(words).tagName).toBe('OUTPUT');
  });

  it('says a cancelled invoice cannot be paid', () => {
    renderCheckout({ kind: 'cancelled' });

    expect(screen.getByRole('alert').textContent).toBe('This invoice was cancelled. Nothing can be paid on it.');
  });

  // The lead gate tells a bot that filled the honeypot it succeeded, and hands it no payment at all.
  it('waits, and shows no form, when it is handed no payment', () => {
    renderCheckout(undefined);

    expect({
      waiting: screen.getByText('Loading the payment form…').tagName,
      form: screen.queryByTestId('embedded-checkout'),
    }).toEqual({ waiting: 'OUTPUT', form: null });
  });

  describe('once Stripe says Checkout is complete', () => {
    // Nothing here writes a payment: the webhook does. The page asks the server what Stripe says.
    it('asks the server where the payment stands, and says it is confirming meanwhile', async () => {
      // An answer that never comes: "meanwhile" must not depend on which tick a mocked answer lands on.
      vi.mocked(invoicePaymentState).mockReturnValue(new Promise(() => undefined));
      renderCheckout(CHECKOUT);
      await complete();

      expect({
        asked: vi.mocked(invoicePaymentState).mock.calls[0],
        meanwhile: screen.getByText('Confirming your payment…').tagName,
      }).toEqual({ asked: [TOKEN], meanwhile: 'OUTPUT' });
    });

    it('says paid when the server does', async () => {
      renderCheckout(CHECKOUT);
      await complete();

      expect((await screen.findByText(/^Paid\. Thank you\./)).tagName).toBe('OUTPUT');
    });

    // The invoice above the form is drawn by the server: it is asked again, so the page says paid as well.
    it('has the page drawn again once the invoice is paid', async () => {
      renderCheckout(CHECKOUT);
      await complete();
      await screen.findByText(/^Paid\. Thank you\./);

      expect(refresh).toHaveBeenCalledOnce();
    });

    it('says the payment is on its way when the money has not settled', async () => {
      vi.mocked(invoicePaymentState).mockImplementation(() => onALaterTick({ kind: 'processing' }));
      renderCheckout(CHECKOUT);
      await complete();

      expect((await screen.findByText(/^Your payment is on its way\./)).tagName).toBe('OUTPUT');
    });

    // Stripe has not caught up yet: the wait goes on, and nothing claims the invoice is paid.
    it('goes on confirming while the server still says unpaid', async () => {
      vi.mocked(invoicePaymentState).mockResolvedValue({ kind: 'unpaid' });
      renderCheckout(CHECKOUT);
      await complete();

      expect({
        shown: screen.getByText('Confirming your payment…').tagName,
        refreshed: refresh.mock.calls.length,
      }).toEqual({ shown: 'OUTPUT', refreshed: 0 });
    });

    it('shows the server’s own words when it refuses to answer', async () => {
      vi.mocked(invoicePaymentState).mockImplementation(() =>
        onALaterTick({ kind: 'refused', message: 'Payment is unavailable right now. Please try again, or call us.' })
      );
      renderCheckout(CHECKOUT);
      await complete();

      expect((await screen.findByRole('alert')).textContent).toBe(
        'Payment is unavailable right now. Please try again, or call us.'
      );
    });

    it('says the link is not valid when no invoice answers to the token any more', async () => {
      vi.mocked(invoicePaymentState).mockImplementation(() => onALaterTick({ kind: 'unknown' }));
      renderCheckout(CHECKOUT);
      await complete();

      expect((await screen.findByRole('alert')).textContent).toBe('This invoice link is not valid.');
    });
  });
});
