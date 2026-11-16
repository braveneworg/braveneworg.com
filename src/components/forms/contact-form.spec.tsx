import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { sendContactMessage } from '@/lib/actions/send-contact-message';

import { ContactForm } from './contact-form';

vi.mock('@/lib/actions/send-contact-message', () => ({ sendContactMessage: vi.fn() }));
const turnstileProps: { resetOn?: unknown }[] = [];

vi.mock('./turnstile', () => ({
  Turnstile: (props: { resetOn?: unknown }) => {
    turnstileProps.push(props);
    return null;
  },
}));

const renderForm = (): ReturnType<typeof userEvent.setup> => {
  render(<ContactForm turnstileSiteKey="1x00000000000000000000AA" email="web@example.com" phone="(919) 555-0100" />);
  return userEvent.setup();
};

const fillRequired = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
  await user.type(screen.getByLabelText('Your name'), 'Pat Owner');
  await user.type(screen.getByLabelText('Email'), 'pat@example.com');
  await user.type(screen.getByLabelText('How can we help?'), 'Can you take on a site rebuild this winter?');
};

describe('ContactForm', () => {
  it('labels every input visibly', () => {
    renderForm();

    expect(
      ['Your name', 'Email', 'Phone (optional)', 'How can we help?'].map(
        (label) => screen.getByLabelText(label).tagName
      )
    ).toEqual(['INPUT', 'INPUT', 'INPUT', 'TEXTAREA']);
  });

  it('posts to the server action, so it works with JavaScript off', () => {
    renderForm();

    expect(screen.getByRole('form', { name: 'Contact' }).getAttribute('action')).toMatch(/^javascript:|^$/);
  });

  it('hides the honeypot from people and assistive technology', () => {
    renderForm();

    expect(
      screen.getByRole('form', { name: 'Contact' }).querySelector('[aria-hidden="true"] input[tabindex="-1"]')
    ).not.toBeNull();
  });

  it('shows errors from the browser-side check, linked to their fields', async () => {
    const user = renderForm();

    await user.click(screen.getByRole('button', { name: 'Send message' }));

    expect(await screen.findByLabelText('How can we help?')).toHaveAccessibleDescription(
      'Tell us why you are writing.'
    );
  });

  it('does not call the server while the browser-side check fails', async () => {
    const user = renderForm();

    await user.click(screen.getByRole('button', { name: 'Send message' }));
    await screen.findByText('Enter your name.');

    expect(sendContactMessage).not.toHaveBeenCalled();
  });

  it('submits valid input to the server action', async () => {
    vi.mocked(sendContactMessage).mockResolvedValue({ success: true });
    const user = renderForm();
    await fillRequired(user);

    await user.click(screen.getByRole('button', { name: 'Send message' }));

    await waitFor(() => expect(sendContactMessage).toHaveBeenCalledOnce());
  });

  // No reply-time claim: the plan makes none for contact.
  it('thanks the visitor once the message is sent', async () => {
    vi.mocked(sendContactMessage).mockResolvedValue({ success: true });
    const user = renderForm();
    await fillRequired(user);

    await user.click(screen.getByRole('button', { name: 'Send message' }));

    expect(await screen.findByRole('status')).toHaveTextContent("Thanks. We'll reply by email.");
  });

  it('shows field errors the server returns, linked to their fields', async () => {
    vi.mocked(sendContactMessage).mockResolvedValue({
      success: false,
      error: 'Check the highlighted fields.',
      fieldErrors: { email: 'Enter an email address, like you@example.com.' },
    });
    const user = renderForm();
    await fillRequired(user);

    await user.click(screen.getByRole('button', { name: 'Send message' }));

    await waitFor(() =>
      expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
        'Enter an email address, like you@example.com.'
      )
    );
  });

  // The email is the only delivery, so when it fails the visitor is handed the
  // other two ways to reach the owner, right in the alert.
  it('announces a form-level error with the email and phone as the way around it', async () => {
    vi.mocked(sendContactMessage).mockResolvedValue({
      success: false,
      error: 'Something went wrong and your message was not sent.',
    });
    const user = renderForm();
    await fillRequired(user);

    await user.click(screen.getByRole('button', { name: 'Send message' }));

    const alert = await screen.findByRole('alert');

    expect({
      text: alert.textContent,
      email: within(alert).getByRole('link', { name: 'web@example.com' }).getAttribute('href'),
      phone: within(alert).getByRole('link', { name: '(919) 555-0100' }).getAttribute('href'),
    }).toEqual({
      text: 'Something went wrong and your message was not sent. You can also email web@example.com or call (919) 555-0100.',
      email: 'mailto:web@example.com',
      phone: 'tel:+19195550100',
    });
  });

  // Cloudflare redeems a token once, so the one this answer was checked with is spent.
  it('hands the widget each answer, so a retry carries a fresh token', async () => {
    const answer = { success: false, error: 'Something went wrong and your message was not sent.' };
    vi.mocked(sendContactMessage).mockResolvedValue(answer);
    const user = renderForm();
    await fillRequired(user);

    await user.click(screen.getByRole('button', { name: 'Send message' }));
    await screen.findByRole('alert');

    expect(turnstileProps.at(-1)?.resetOn).toBe(answer);
  });
});
