import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { requestPromoCode } from '@/lib/actions/request-promo-code';

import { PromoCodeRequestForm } from './promo-code-request-form';

vi.mock('@/lib/actions/request-promo-code', () => ({ requestPromoCode: vi.fn() }));
const turnstileProps: { resetOn?: unknown }[] = [];

vi.mock('./turnstile', () => ({
  Turnstile: (props: { resetOn?: unknown }) => {
    turnstileProps.push(props);
    return null;
  },
}));

const renderForm = (): ReturnType<typeof userEvent.setup> => {
  render(<PromoCodeRequestForm turnstileSiteKey="1x00000000000000000000AA" />);
  return userEvent.setup();
};

const submitWith = async (user: ReturnType<typeof userEvent.setup>, email: string): Promise<void> => {
  await user.type(screen.getByLabelText('Email'), email);
  await user.click(screen.getByRole('button', { name: 'Email me a code' }));
};

describe('PromoCodeRequestForm', () => {
  it('asks for an email address and nothing else', () => {
    renderForm();

    expect(screen.getAllByRole('textbox').map((input) => input.getAttribute('name'))).toEqual(['email']);
  });

  it('explains what will happen', () => {
    renderForm();

    expect(screen.getByText('We’ll email you a code for a discount off the website audit.')).toBeInTheDocument();
  });

  it('hides the honeypot from people and assistive technology', () => {
    const { container } = render(<PromoCodeRequestForm turnstileSiteKey="key" />);

    expect(container.querySelector('[aria-hidden="true"] input[tabindex="-1"]')).not.toBeNull();
  });

  it('checks the address in the browser before calling the server', async () => {
    const user = renderForm();

    await submitWith(user, 'not-an-email');

    expect({
      called: vi.mocked(requestPromoCode).mock.calls.length,
      shown: (await screen.findByText('Enter an email address, like you@example.com.')).tagName,
    }).toEqual({ called: 0, shown: 'P' });
  });

  it('submits a valid address to the server action', async () => {
    vi.mocked(requestPromoCode).mockResolvedValue({ success: true });
    const user = renderForm();

    await submitWith(user, 'pat@example.com');

    await waitFor(() => expect(vi.mocked(requestPromoCode).mock.calls[0]?.[1].get('email')).toBe('pat@example.com'));
  });

  // Decision: the modal says "check your email" after submit, with the
  // address, since nothing else confirms the request.
  it('tells the visitor to check their email once the code is sent', async () => {
    vi.mocked(requestPromoCode).mockResolvedValue({ success: true });
    const user = renderForm();

    await submitWith(user, 'pat@example.com');

    expect(await screen.findByRole('status')).toHaveTextContent('Check your email: we sent a code to pat@example.com.');
  });

  it('announces a form-level error and keeps the form', async () => {
    vi.mocked(requestPromoCode).mockResolvedValue({ success: false, error: 'No promo code is on offer right now.' });
    const user = renderForm();

    await submitWith(user, 'pat@example.com');

    expect({
      alert: (await screen.findByRole('alert')).textContent,
      form: screen.getByRole('button', { name: 'Email me a code' }).tagName,
    }).toEqual({ alert: 'No promo code is on offer right now.', form: 'BUTTON' });
  });

  it('shows a field error the server returns, linked to the field', async () => {
    vi.mocked(requestPromoCode).mockResolvedValue({
      success: false,
      error: 'Check the highlighted fields.',
      fieldErrors: { email: 'Enter an email address, like you@example.com.' },
    });
    const user = renderForm();

    await submitWith(user, 'pat@example.com');

    await waitFor(() =>
      expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
        'Enter an email address, like you@example.com.'
      )
    );
  });

  // Cloudflare redeems a token once, so the one this answer was checked with is spent.
  it('hands the widget each answer, so a retry carries a fresh token', async () => {
    const answer = { success: false, error: 'No promo code is on offer right now.' };
    vi.mocked(requestPromoCode).mockResolvedValue(answer);
    const user = renderForm();

    await submitWith(user, 'pat@example.com');
    await screen.findByRole('alert');

    expect(turnstileProps.at(-1)?.resetOn).toBe(answer);
  });
});
