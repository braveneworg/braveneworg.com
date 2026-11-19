import { loadStripe } from '@stripe/stripe-js/pure';
import { act, render, screen } from '@testing-library/react';

import { auditPaymentStatus, startAuditCheckout } from '@/lib/actions/audit-checkout';

import { AuditCheckout } from './audit-checkout';

vi.mock('@/lib/actions/audit-checkout', () => ({ startAuditCheckout: vi.fn(), auditPaymentStatus: vi.fn() }));
vi.mock('./audits-full', () => ({
  AuditsFull: ({
    heading,
    message,
    turnstileSiteKey,
    nonce,
    prefill,
  }: {
    heading?: string;
    message: string;
    turnstileSiteKey: string;
    nonce?: string;
    prefill?: object;
  }) => (
    <section
      aria-label="Audits full"
      data-heading={heading}
      data-message={message}
      data-site-key={turnstileSiteKey}
      data-nonce={nonce}
      data-prefill={JSON.stringify(prefill ?? null)}
    />
  ),
}));
// Only the entry point without the import side effect is replaced. The bare
// `@stripe/stripe-js` is left real on purpose: imported anywhere under this
// component, it would add Stripe's script to the document, and the first spec
// below would see it.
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

const TOKEN = 'd'.repeat(64);
const WHEN_FULL = {
  turnstileSiteKey: '1x00000000000000000000AA',
  nonce: 'nonce-1',
  prefill: { email: 'pat@example.com' },
};
const FULL = { heading: 'Audits are full right now', message: 'Every audit slot is taken. Leave your email.' };

// A server action answers on a later tick, after the first render has shown
// its loading status; the specs for the server's first answer wait on that.
const onALaterTick = <T,>(value: T): Promise<T> =>
  new Promise((resolve) => {
    setTimeout(() => resolve(value), 0);
  });

const renderCheckout = (onStatus = vi.fn()): ReturnType<typeof render> =>
  render(
    <AuditCheckout
      payToken={TOKEN}
      publishableKey="pk_test_placeholder"
      amount={250}
      onPaid={onStatus}
      whenFull={WHEN_FULL}
    />
  );

describe('AuditCheckout', () => {
  beforeEach(() => {
    providerOptions.length = 0;
    vi.mocked(startAuditCheckout).mockResolvedValue({
      success: true,
      data: { kind: 'checkout', clientSecret: 'cs_s' },
    });
    vi.mocked(auditPaymentStatus).mockResolvedValue({ success: true, data: 'paid' });
  });

  // Decision: the site sets no cookie for a visitor. Stripe.js sets two as
  // soon as it is on a page, so it is asked for with the payment form and
  // nowhere else: not by a page that only has this component in its bundle.
  it('adds no Stripe script to the page by being imported', () => {
    expect(document.querySelector('script[src*="js.stripe.com"]')).toBeNull();
  });

  it('does not ask for Stripe.js before there is a payment form to show', () => {
    vi.mocked(startAuditCheckout).mockReturnValue(new Promise(() => {}));
    renderCheckout();

    expect(loadStripe).not.toHaveBeenCalled();
  });

  it('does not ask for Stripe.js for a request already paid', async () => {
    vi.mocked(startAuditCheckout).mockReturnValue(onALaterTick({ success: true, data: { kind: 'paid' } }));
    renderCheckout();
    await screen.findByText(/^Paid\./);

    expect(loadStripe).not.toHaveBeenCalled();
  });

  // Stripe.js is loaded once per key, so this spec has a key of its own.
  it('asks for Stripe.js with the publishable key once the payment form is shown', async () => {
    render(<AuditCheckout payToken={TOKEN} publishableKey="pk_test_first" amount={250} whenFull={WHEN_FULL} />);
    await screen.findByTestId('embedded-checkout');

    expect(loadStripe).toHaveBeenCalledWith('pk_test_first');
  });

  // Decision: while full, the pay step refuses too, and offers the waitlist
  // in the owner's words, to the address the request already holds.
  describe('when the server says audits are full', () => {
    beforeEach(() => {
      vi.mocked(startAuditCheckout).mockReturnValue(
        onALaterTick({ success: true, data: { kind: 'full', notice: FULL } })
      );
    });

    it('shows the owner’s heading and message with the waitlist form in place of the payment form', async () => {
      renderCheckout();
      const full = await screen.findByRole('region', { name: 'Audits full' });

      expect({
        heading: full.getAttribute('data-heading'),
        message: full.getAttribute('data-message'),
        checkout: screen.queryByTestId('embedded-checkout'),
      }).toEqual({ heading: FULL.heading, message: FULL.message, checkout: null });
    });

    it('hands the waitlist form the Turnstile key, the nonce and the requester’s details', async () => {
      renderCheckout();
      const full = await screen.findByRole('region', { name: 'Audits full' });

      expect({
        siteKey: full.getAttribute('data-site-key'),
        nonce: full.getAttribute('data-nonce'),
        prefill: full.getAttribute('data-prefill'),
      }).toEqual({ siteKey: WHEN_FULL.turnstileSiteKey, nonce: 'nonce-1', prefill: '{"email":"pat@example.com"}' });
    });

    it('never asks for Stripe.js, and tells the parent nothing was paid', async () => {
      const onPaid = vi.fn();
      renderCheckout(onPaid);
      await screen.findByRole('region', { name: 'Audits full' });

      expect({ stripe: vi.mocked(loadStripe).mock.calls.length, told: onPaid.mock.calls.length }).toEqual({
        stripe: 0,
        told: 0,
      });
    });
  });

  it('asks the server for the session with the pay token', async () => {
    renderCheckout();
    await screen.findByTestId('embedded-checkout');

    expect(startAuditCheckout).toHaveBeenCalledWith(TOKEN);
  });

  it('renders Stripe’s Embedded Checkout once the session is ready, fed its client secret', async () => {
    renderCheckout();
    await screen.findByTestId('embedded-checkout');

    expect(await providerOptions[0]?.fetchClientSecret()).toBe('cs_s');
  });

  it('says it is loading until then', () => {
    vi.mocked(startAuditCheckout).mockReturnValue(new Promise(() => {}));
    renderCheckout();

    expect(screen.getByRole('status')).toHaveTextContent('Loading the payment form');
  });

  // Decision: the browser never records a payment; after Checkout completes it
  // asks the server, which reads Stripe, and shows what Stripe says.
  it('confirms the payment after Checkout completes, once the server agrees', async () => {
    const onPaid = vi.fn();
    renderCheckout(onPaid);
    await screen.findByTestId('embedded-checkout');

    await act(async () => providerOptions[0]?.onComplete?.());

    expect({
      text: (await screen.findByRole('status')).textContent,
      asked: vi.mocked(auditPaymentStatus).mock.calls[0],
      told: onPaid.mock.calls.length,
    }).toEqual({
      text: expect.stringContaining('Paid. We’ll send a recorded video of your site within 2 business days.'),
      asked: [TOKEN],
      told: 1,
    });
  });

  it('says the payment is still on its way when Stripe has not settled it', async () => {
    vi.mocked(auditPaymentStatus).mockResolvedValue({ success: true, data: 'processing' });
    renderCheckout();
    await screen.findByTestId('embedded-checkout');

    await act(async () => providerOptions[0]?.onComplete?.());

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Your payment is on its way. We’ll email you as soon as it is confirmed.'
    );
  });

  // The loading status is on screen until the server answers, so these wait
  // for the answer's own text rather than for the first status element.
  it('shows the confirmation at once for a request already paid', async () => {
    vi.mocked(startAuditCheckout).mockReturnValue(onALaterTick({ success: true, data: { kind: 'paid' } }));
    const onPaid = vi.fn();
    renderCheckout(onPaid);
    const status = await screen.findByText(/^Paid\./);

    expect({
      role: status.closest('output'),
      stripe: screen.queryByTestId('embedded-checkout'),
      told: onPaid.mock.calls.length,
    }).toEqual({ role: status, stripe: null, told: 1 });
  });

  it('shows the processing note for a request whose payment is settling', async () => {
    vi.mocked(startAuditCheckout).mockReturnValue(onALaterTick({ success: true, data: { kind: 'processing' } }));
    renderCheckout();

    expect(await screen.findByText(/^Your payment is on its way\./)).toHaveRole('status');
  });

  it('shows the server’s error when the session cannot start', async () => {
    vi.mocked(startAuditCheckout).mockResolvedValue({
      success: false,
      error: 'Payment is unavailable right now. Please try again, or call us.',
    });
    renderCheckout();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Payment is unavailable right now. Please try again, or call us.'
    );
  });

  it('treats an unknown token as an invalid link', async () => {
    vi.mocked(startAuditCheckout).mockResolvedValue({ success: true, data: { kind: 'unknown' } });
    renderCheckout();

    expect(await screen.findByRole('alert')).toHaveTextContent('This payment link is not valid.');
  });

  it('keeps confirming while Stripe still reports the session unpaid', async () => {
    vi.mocked(auditPaymentStatus).mockResolvedValue({ success: true, data: 'unpaid' });
    renderCheckout();
    await screen.findByTestId('embedded-checkout');

    await act(async () => providerOptions[0]?.onComplete?.());

    expect(await screen.findByRole('status')).toHaveTextContent('Confirming your payment…');
  });

  it('treats a token the server no longer knows as an invalid link after completion', async () => {
    vi.mocked(auditPaymentStatus).mockResolvedValue({ success: true, data: 'unknown' });
    renderCheckout();
    await screen.findByTestId('embedded-checkout');

    await act(async () => providerOptions[0]?.onComplete?.());

    expect(await screen.findByRole('alert')).toHaveTextContent('This payment link is not valid.');
  });

  it('ignores a session that arrives after the component is gone', async () => {
    let resolve: (value: Awaited<ReturnType<typeof startAuditCheckout>>) => void = () => {};
    vi.mocked(startAuditCheckout).mockReturnValue(
      new Promise((done) => {
        resolve = done;
      })
    );
    const { unmount } = renderCheckout();

    unmount();
    await act(async () => resolve({ success: true, data: { kind: 'checkout', clientSecret: 'late' } }));

    expect(providerOptions).toEqual([]);
  });

  it('shows the error when the status check fails after completion', async () => {
    vi.mocked(auditPaymentStatus).mockResolvedValue({ success: false, error: 'Payment is unavailable right now.' });
    renderCheckout();
    await screen.findByTestId('embedded-checkout');

    await act(async () => providerOptions[0]?.onComplete?.());

    expect(await screen.findByRole('alert')).toHaveTextContent('Payment is unavailable right now.');
  });
});
