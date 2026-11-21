import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { submitAuditRequest } from '@/lib/actions/submit-audit-request';

import { AuditForm } from './audit-form';

vi.mock('@/lib/actions/submit-audit-request', () => ({ submitAuditRequest: vi.fn() }));
const turnstileProps: { resetOn?: unknown }[] = [];

vi.mock('./turnstile', () => ({
  Turnstile: (props: { resetOn?: unknown }) => {
    turnstileProps.push(props);
    return null;
  },
}));
vi.mock('./promo-code-field', () => ({
  PromoCodeField: ({
    amount,
    registration,
    error,
    onRequestCode,
  }: {
    amount: number;
    registration: { name: string };
    error?: string;
    onRequestCode: () => void;
  }) => (
    <>
      <label>
        Promo code
        <input name={registration.name} data-amount={amount} data-error={error} />
      </label>
      <button type="button" onClick={onRequestCode}>
        Request one
      </button>
    </>
  ),
}));
vi.mock('./promo-code-request-form', () => ({
  PromoCodeRequestForm: ({ turnstileSiteKey }: { turnstileSiteKey: string }) => (
    <form aria-label="Request a promo code" data-site-key={turnstileSiteKey} />
  ),
}));
vi.mock('./audit-checkout', () => ({
  AuditCheckout: ({ payToken, onPaid, whenFull }: { payToken: string; onPaid?: () => void; whenFull: object }) => (
    <button
      type="button"
      data-testid="checkout"
      data-token={payToken}
      data-when-full={JSON.stringify(whenFull)}
      onClick={onPaid}
    >
      Fake checkout
    </button>
  ),
}));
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

const SOURCE = { utm_source: 'google', referrer: 'https://google.com/' };
const CHECKOUT = { publishableKey: 'pk_test_placeholder', amount: 250 };
const TOKEN = 'c'.repeat(64);
const FULL = { heading: 'Audits are full right now', message: 'Every audit slot is taken. Leave your email.' };

/** `null` renders the form with no Stripe settings at all. */
const renderForm = (checkout: typeof CHECKOUT | null = CHECKOUT): ReturnType<typeof userEvent.setup> => {
  render(
    <AuditForm
      source={SOURCE}
      turnstileSiteKey="1x00000000000000000000AA"
      nonce="nonce-1"
      checkout={checkout ?? undefined}
    />
  );
  return userEvent.setup();
};

const submitFilled = async (checkout?: typeof CHECKOUT | null): Promise<ReturnType<typeof userEvent.setup>> => {
  const user = renderForm(checkout);
  await fillRequired(user);
  await user.click(screen.getByRole('button', { name: 'Request a website audit' }));
  return user;
};

const fillRequired = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
  await user.type(screen.getByLabelText('Business name'), 'North Carolina Pro Services');
  await user.type(screen.getByLabelText('Website'), 'ncpsweb.com');
  await user.type(screen.getByLabelText('Your name'), 'Pat Owner');
  await user.type(screen.getByLabelText('Email'), 'pat@example.com');
};

describe('AuditForm', () => {
  // 3e · 1: the audit is the orange button, and this is the audit itself.
  it('draws the request button in the orange', () => {
    renderForm();

    expect(screen.getByRole('button', { name: 'Request a website audit' })).toHaveClass('bg-orange');
  });

  it('labels every input visibly', () => {
    renderForm();

    expect(
      ['Business name', 'Website', 'Your name', 'Email', 'Phone (optional)', "What's bothering you? (optional)"].map(
        (label) => screen.getByLabelText(label).tagName
      )
    ).toEqual(['INPUT', 'INPUT', 'INPUT', 'INPUT', 'INPUT', 'TEXTAREA']);
  });

  it('posts to the server action, so it works with JavaScript off', () => {
    const { container } = render(<AuditForm source={SOURCE} turnstileSiteKey="key" />);

    expect(container.querySelector('form')?.getAttribute('action')).toMatch(/^javascript:|^$/);
  });

  it('carries where the visitor came from in hidden inputs', () => {
    const { container } = render(<AuditForm source={SOURCE} turnstileSiteKey="key" />);

    expect(
      [...container.querySelectorAll('input[type="hidden"]')].map((input) => [
        input.getAttribute('name'),
        input.getAttribute('value'),
      ])
    ).toEqual(
      expect.arrayContaining([
        ['utm_source', 'google'],
        ['referrer', 'https://google.com/'],
      ])
    );
  });

  it('hides the honeypot from people and assistive technology', () => {
    const { container } = render(<AuditForm source={SOURCE} turnstileSiteKey="key" />);

    expect(container.querySelector('[aria-hidden="true"] input[tabindex="-1"]')).not.toBeNull();
  });

  it('shows errors from the browser-side check, linked to their fields', async () => {
    const user = renderForm();

    await user.click(screen.getByRole('button', { name: 'Request a website audit' }));

    expect(await screen.findByLabelText('Business name')).toHaveAccessibleDescription('Enter your business name.');
  });

  it('does not call the server while the browser-side check fails', async () => {
    const user = renderForm();

    await user.click(screen.getByRole('button', { name: 'Request a website audit' }));
    await screen.findByText('Enter your business name.');

    expect(submitAuditRequest).not.toHaveBeenCalled();
  });

  it('submits valid input to the server action', async () => {
    vi.mocked(submitAuditRequest).mockResolvedValue({ success: true });
    const user = renderForm();
    await fillRequired(user);

    await user.click(screen.getByRole('button', { name: 'Request a website audit' }));

    await waitFor(() => expect(submitAuditRequest).toHaveBeenCalledOnce());
  });

  // Decision: a form filled in before the last slot went is refused, and the
  // visitor is offered the waitlist with what they already typed.
  describe('when the server says audits are full', () => {
    beforeEach(() => {
      vi.mocked(submitAuditRequest).mockResolvedValue({ success: false, full: FULL, error: FULL.message });
    });

    const submitFilledWithPhone = async (): Promise<ReturnType<typeof userEvent.setup>> => {
      const user = renderForm();
      await fillRequired(user);
      await user.type(screen.getByLabelText('Phone (optional)'), '(919) 555-0100');
      await user.click(screen.getByRole('button', { name: 'Request a website audit' }));
      return user;
    };

    it('announces the owner’s message and keeps the form', async () => {
      await submitFilled();

      expect({
        alert: (await screen.findByRole('alert')).textContent,
        form: screen.getByRole('form', { name: 'Audit request' }).tagName,
      }).toEqual({ alert: FULL.message, form: 'FORM' });
    });

    // The dialog's title is the owner's heading, so the body does not repeat it.
    it('opens a dialog titled with the owner’s heading, holding the message and the waitlist form', async () => {
      await submitFilled();
      const dialog = await screen.findByRole('dialog', { name: FULL.heading });
      const full = screen.getByRole('region', { name: 'Audits full' });

      expect({
        open: dialog.hasAttribute('open'),
        inside: dialog.contains(full),
        heading: full.getAttribute('data-heading'),
        message: full.getAttribute('data-message'),
      }).toEqual({ open: true, inside: true, heading: null, message: FULL.message });
    });

    it('starts the waitlist form with the email and the phone already typed', async () => {
      await submitFilledWithPhone();
      const full = await screen.findByRole('region', { name: 'Audits full' });

      expect({
        prefill: full.getAttribute('data-prefill'),
        siteKey: full.getAttribute('data-site-key'),
        nonce: full.getAttribute('data-nonce'),
      }).toEqual({
        prefill: '{"email":"pat@example.com","phone":"(919) 555-0100"}',
        siteKey: '1x00000000000000000000AA',
        nonce: 'nonce-1',
      });
    });

    // A form never nests: the dialog sits beside the audit form.
    it('keeps the dialog outside the audit form', async () => {
      await submitFilled();
      await screen.findByRole('dialog', { name: FULL.heading });

      expect(screen.getByRole('form', { name: 'Audit request' }).querySelector('dialog')).toBeNull();
    });

    it('closes from its close button, leaving the message on the page', async () => {
      const user = await submitFilled();
      const dialog = await screen.findByRole('dialog', { name: FULL.heading });

      await user.click(screen.getByRole('button', { name: 'Close' }));

      expect({ open: dialog.hasAttribute('open'), alert: screen.getByRole('alert').textContent }).toEqual({
        open: false,
        alert: FULL.message,
      });
    });

    it('opens again when the form is sent again and refused again', async () => {
      const user = await submitFilled();
      const dialog = await screen.findByRole('dialog', { name: FULL.heading });
      await user.click(screen.getByRole('button', { name: 'Close' }));
      vi.mocked(submitAuditRequest).mockResolvedValue({ success: false, full: FULL, error: FULL.message });

      await user.click(screen.getByRole('button', { name: 'Request a website audit' }));

      await waitFor(() => expect(dialog.hasAttribute('open')).toBe(true));
    });
  });

  it('opens no waitlist dialog for any other refusal', async () => {
    vi.mocked(submitAuditRequest).mockResolvedValue({ success: false, error: 'Something went wrong.' });

    await submitFilled();
    await screen.findByRole('alert');

    expect(screen.queryByRole('region', { name: 'Audits full' })).toBeNull();
  });

  describe('once the request is in', () => {
    beforeEach(() => {
      vi.mocked(submitAuditRequest).mockResolvedValue({ success: true, payToken: TOKEN, amount: 250 });
    });

    // Decision: the two business days run from payment, so the thank-you
    // says so. No link to pay is emailed, so it also says this page is where
    // to pay.
    it('thanks the visitor, makes the promise conditional on paying, and says to pay on this page', async () => {
      await submitFilled();

      expect(await screen.findByRole('status')).toHaveTextContent(
        'Thanks, your request is in. Pay $250 to confirm it and we’ll send a recorded video of your site within 2 business days. Pay on this page: we don’t email a link.'
      );
    });

    // With JavaScript off the same control is a plain link to the pay page.
    it('offers a pay button that is a link to the pay page', async () => {
      await submitFilled();

      expect((await screen.findByRole('link', { name: 'Pay $250 to confirm' })).getAttribute('href')).toBe(
        `/audit/pay/${TOKEN}`
      );
    });

    it('draws the pay button in the orange, as the request button was', async () => {
      await submitFilled();

      expect(await screen.findByRole('link', { name: 'Pay $250 to confirm' })).toHaveClass('bg-orange');
    });

    it('opens Checkout for the stored request in a modal instead of leaving the page', async () => {
      const user = await submitFilled();

      await user.click(await screen.findByRole('link', { name: 'Pay $250 to confirm' }));

      expect({
        dialog: screen.getByRole('dialog', { name: 'Pay for your website audit' }).hasAttribute('open'),
        token: screen.getByTestId('checkout').getAttribute('data-token'),
      }).toEqual({ dialog: true, token: TOKEN });
    });

    // The last slot can go between the request and the payment: the pay
    // step then offers the waitlist to the address just typed.
    it('hands Checkout what the waitlist form needs if audits fill before the payment', async () => {
      const user = await submitFilled();

      await user.click(await screen.findByRole('link', { name: 'Pay $250 to confirm' }));

      expect(JSON.parse(screen.getByTestId('checkout').getAttribute('data-when-full') ?? '{}')).toEqual({
        turnstileSiteKey: '1x00000000000000000000AA',
        nonce: 'nonce-1',
        prefill: { email: 'pat@example.com', phone: '' },
      });
    });

    it('closes the modal from its close button and keeps the pay button', async () => {
      const user = await submitFilled();
      await user.click(await screen.findByRole('link', { name: 'Pay $250 to confirm' }));

      await user.click(screen.getByRole('button', { name: 'Close' }));

      expect({
        open: screen.getByRole('dialog', { hidden: true }).hasAttribute('open'),
        button: screen.getByRole('link', { name: 'Pay $250 to confirm' }).tagName,
      }).toEqual({ open: false, button: 'A' });
    });

    it('changes the thank-you to paid once Checkout confirms, and drops the button', async () => {
      const user = await submitFilled();
      await user.click(await screen.findByRole('link', { name: 'Pay $250 to confirm' }));

      await user.click(screen.getByTestId('checkout'));

      expect({
        text: screen.getByRole('status').textContent,
        button: screen.queryByRole('link', { name: 'Pay $250 to confirm' }),
      }).toEqual({ text: 'Paid. We’ll send a recorded video of your site within 2 business days.', button: null });
    });

    // The amount owed is the server's to state. The audit price the page was
    // rendered with is not it: a promo code may have been redeemed since.
    it('never guesses a price: an answer without an amount owed gets no pay button', async () => {
      vi.mocked(submitAuditRequest).mockResolvedValue({ success: true, payToken: TOKEN });

      await submitFilled();

      expect({
        text: (await screen.findByRole('status')).textContent,
        button: screen.queryByRole('link', { name: /Pay/ }),
      }).toEqual({ text: 'Thanks, your request is in. We’ll be in touch about the next step.', button: null });
    });

    it('thanks without a pay button when Stripe is not configured', async () => {
      await submitFilled(null);

      expect({
        text: (await screen.findByRole('status')).textContent,
        button: screen.queryByRole('link', { name: /Pay/ }),
      }).toEqual({ text: 'Thanks, your request is in. We’ll be in touch about the next step.', button: null });
    });
  });

  describe('promo code', () => {
    it('offers the field with the audit’s price when Stripe is configured', () => {
      renderForm();

      expect(screen.getByLabelText('Promo code').getAttribute('data-amount')).toBe('250');
    });

    // Without Stripe there is no payment to discount, so no field.
    it('leaves the field out without Stripe', () => {
      renderForm(null);

      expect(screen.queryByLabelText('Promo code')).toBeNull();
    });

    it('submits the code with the request', async () => {
      vi.mocked(submitAuditRequest).mockResolvedValue({ success: true });
      const user = renderForm();
      await fillRequired(user);
      await user.type(screen.getByLabelText('Promo code'), 'EAKWTMC');

      await user.click(screen.getByRole('button', { name: 'Request a website audit' }));

      await waitFor(() => expect(vi.mocked(submitAuditRequest).mock.calls[0]?.[1].get('promoCode')).toBe('EAKWTMC'));
    });

    it('hands the field the server’s error for it', async () => {
      vi.mocked(submitAuditRequest).mockResolvedValue({
        success: false,
        error: 'Check the highlighted fields.',
        fieldErrors: { promoCode: 'That code is not valid.' },
      });
      const user = renderForm();
      await fillRequired(user);

      await user.click(screen.getByRole('button', { name: 'Request a website audit' }));

      await waitFor(() =>
        expect(screen.getByLabelText('Promo code').getAttribute('data-error')).toBe('That code is not valid.')
      );
    });

    // Decision: "Request one" opens a modal with the code-request form,
    // outside the audit form so the two forms never nest.
    it('opens the request-a-code modal from the field, with the Turnstile key', async () => {
      const user = renderForm();

      await user.click(screen.getByRole('button', { name: 'Request one' }));

      expect({
        dialog: screen.getByRole('dialog', { name: 'Request a promo code' }).hasAttribute('open'),
        form: screen.getByRole('form', { name: 'Request a promo code' }).getAttribute('data-site-key'),
        nested: screen.getByRole('form', { name: 'Audit request' }).querySelector('form'),
      }).toEqual({ dialog: true, form: '1x00000000000000000000AA', nested: null });
    });

    it('closes the request-a-code modal from its close button', async () => {
      const user = renderForm();
      await user.click(screen.getByRole('button', { name: 'Request one' }));

      await user.click(screen.getByRole('button', { name: 'Close' }));

      expect(screen.getByRole('dialog', { hidden: true }).hasAttribute('open')).toBe(false);
    });

    // Decision: the discount is fixed when the request is stored, so the
    // thank-you and the pay button show the price the server fixed.
    it('thanks with the price the server fixed, discount included', async () => {
      vi.mocked(submitAuditRequest).mockResolvedValue({ success: true, payToken: TOKEN, amount: 167.5 });

      await submitFilled();

      expect({
        status: (await screen.findByRole('status')).textContent,
        button: screen.getByRole('link', { name: 'Pay $167.50 to confirm' }).getAttribute('href'),
      }).toEqual({
        status:
          'Thanks, your request is in. Pay $167.50 to confirm it and we’ll send a recorded video of your site within 2 business days. Pay on this page: we don’t email a link.',
        button: `/audit/pay/${TOKEN}`,
      });
    });
  });

  it('shows field errors the server returns, linked to their fields', async () => {
    vi.mocked(submitAuditRequest).mockResolvedValue({
      success: false,
      error: 'Check the highlighted fields.',
      fieldErrors: { email: 'Enter an email address, like you@example.com.' },
    });
    const user = renderForm();
    await fillRequired(user);

    await user.click(screen.getByRole('button', { name: 'Request a website audit' }));

    await waitFor(() =>
      expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
        'Enter an email address, like you@example.com.'
      )
    );
  });

  it('announces a form-level error', async () => {
    vi.mocked(submitAuditRequest).mockResolvedValue({ success: false, error: 'Something went wrong.' });
    const user = renderForm();
    await fillRequired(user);

    await user.click(screen.getByRole('button', { name: 'Request a website audit' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.');
  });

  // Cloudflare redeems a token once, so the one this answer was checked with is spent.
  it('hands the widget each answer, so a retry carries a fresh token', async () => {
    const answer = { success: false, error: 'Something went wrong.' };
    vi.mocked(submitAuditRequest).mockResolvedValue(answer);
    const user = renderForm();
    await fillRequired(user);

    await user.click(screen.getByRole('button', { name: 'Request a website audit' }));
    await screen.findByRole('alert');

    expect(turnstileProps.at(-1)?.resetOn).toBe(answer);
  });
});
