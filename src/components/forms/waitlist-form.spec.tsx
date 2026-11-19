import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { joinWaitlist } from '@/lib/actions/join-waitlist';

import { WaitlistForm } from './waitlist-form';

vi.mock('@/lib/actions/join-waitlist', () => ({ joinWaitlist: vi.fn() }));
const turnstileProps: { siteKey?: string; nonce?: string; resetOn?: unknown }[] = [];

vi.mock('./turnstile', () => ({
  Turnstile: (props: { siteKey?: string; nonce?: string; resetOn?: unknown }) => {
    turnstileProps.push(props);
    return null;
  },
}));

const SITE_KEY = '1x00000000000000000000AA';

const renderForm = (prefill?: { email?: string; phone?: string }): ReturnType<typeof userEvent.setup> => {
  render(<WaitlistForm turnstileSiteKey={SITE_KEY} nonce="nonce-1" prefill={prefill} />);
  return userEvent.setup();
};

const submitWith = async (user: ReturnType<typeof userEvent.setup>, email: string, phone?: string): Promise<void> => {
  await user.type(screen.getByLabelText('Email'), email);

  if (phone) {
    await user.type(screen.getByLabelText('Phone (optional)'), phone);
  }

  await user.click(screen.getByRole('button', { name: 'Join the waitlist' }));
};

describe('WaitlistForm', () => {
  // Decision: email required, phone optional, and nothing else is asked.
  it('asks for an email and an optional phone number, and nothing else', () => {
    renderForm();

    expect(
      screen.getAllByRole('textbox').map((input) => [input.getAttribute('name'), input.hasAttribute('required')])
    ).toEqual([
      ['email', true],
      ['phone', false],
    ]);
  });

  it('posts to the server action, so it reaches the server with JavaScript off', () => {
    renderForm();

    expect(screen.getByRole('form', { name: 'Join the waitlist' }).tagName).toBe('FORM');
  });

  // A visitor refused by the audit form has typed both already.
  it('starts with the email and the phone it is handed', () => {
    renderForm({ email: 'pat@example.com', phone: '(919) 555-0100' });

    expect(screen.getAllByRole('textbox').map((input) => (input as HTMLInputElement).value)).toEqual([
      'pat@example.com',
      '(919) 555-0100',
    ]);
  });

  it('hides the honeypot from people and assistive technology', () => {
    const { container } = render(<WaitlistForm turnstileSiteKey="key" />);

    expect(container.querySelector('[aria-hidden="true"] input[tabindex="-1"]')).not.toBeNull();
  });

  it('gives the Turnstile widget the site key and the nonce', () => {
    renderForm();

    expect(turnstileProps.at(-1)).toMatchObject({ siteKey: SITE_KEY, nonce: 'nonce-1' });
  });

  it('checks the address in the browser before calling the server', async () => {
    const user = renderForm();

    await submitWith(user, 'not-an-email');

    expect({
      called: vi.mocked(joinWaitlist).mock.calls.length,
      shown: (await screen.findByText('Enter an email address, like you@example.com.')).tagName,
    }).toEqual({ called: 0, shown: 'P' });
  });

  it('submits the email and the phone to the server action', async () => {
    vi.mocked(joinWaitlist).mockResolvedValue({ success: true });
    const user = renderForm();

    await submitWith(user, 'pat@example.com', '(919) 555-0100');

    await waitFor(() =>
      expect(['email', 'phone'].map((name) => vi.mocked(joinWaitlist).mock.calls[0]?.[1].get(name))).toEqual([
        'pat@example.com',
        '(919) 555-0100',
      ])
    );
  });

  it('submits a prefilled form as it stands', async () => {
    vi.mocked(joinWaitlist).mockResolvedValue({ success: true });
    const user = renderForm({ email: 'pat@example.com' });

    await user.click(screen.getByRole('button', { name: 'Join the waitlist' }));

    await waitFor(() => expect(vi.mocked(joinWaitlist).mock.calls[0]?.[1].get('email')).toBe('pat@example.com'));
  });

  // Decision: the visitor is sent nothing, so the page is the only
  // confirmation, and it promises a person getting in touch, not an email.
  it('confirms on the page, naming the address, once the entry is stored', async () => {
    vi.mocked(joinWaitlist).mockResolvedValue({ success: true });
    const user = renderForm();

    await submitWith(user, 'pat@example.com');

    expect(await screen.findByRole('status')).toHaveTextContent(
      'You’re on the waitlist. We’ll get in touch at pat@example.com when a slot opens.'
    );
  });

  it('announces a form-level error and keeps the form', async () => {
    vi.mocked(joinWaitlist).mockResolvedValue({ success: false, error: 'Too many requests from your connection.' });
    const user = renderForm();

    await submitWith(user, 'pat@example.com');

    expect({
      alert: (await screen.findByRole('alert')).textContent,
      form: screen.getByRole('button', { name: 'Join the waitlist' }).tagName,
    }).toEqual({ alert: 'Too many requests from your connection.', form: 'BUTTON' });
  });

  // The phone field's hint and its error both describe it, in that order.
  it('shows a field error the server returns, linked to the field after its hint', async () => {
    vi.mocked(joinWaitlist).mockResolvedValue({
      success: false,
      error: 'Check the highlighted fields.',
      fieldErrors: { phone: 'Keep this under 40 characters.' },
    });
    const user = renderForm();

    await submitWith(user, 'pat@example.com', '(919) 555-0100');

    await waitFor(() =>
      expect(screen.getByLabelText('Phone (optional)')).toHaveAccessibleDescription(
        'If you would rather get a call. Keep this under 40 characters.'
      )
    );
  });

  // Cloudflare redeems a token once, so the one this answer was checked with is spent.
  it('hands the widget each answer, so a retry carries a fresh token', async () => {
    const answer = { success: false, error: 'Too many requests from your connection.' };
    vi.mocked(joinWaitlist).mockResolvedValue(answer);
    const user = renderForm();

    await submitWith(user, 'pat@example.com');
    await screen.findByRole('alert');

    expect(turnstileProps.at(-1)?.resetOn).toBe(answer);
  });
});
