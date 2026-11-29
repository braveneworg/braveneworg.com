/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { sendContactMessage } from '@/lib/actions/send-contact-message';

import { ContactForm } from './contact-form';

vi.mock('@/lib/actions/send-contact-message', () => ({ sendContactMessage: vi.fn() }));
// The widget is the shell's; `lead-form.spec.tsx` holds what the shell does with it.
vi.mock('./turnstile', () => ({ Turnstile: () => null }));

const renderForm = (): ReturnType<typeof userEvent.setup> => {
  render(<ContactForm turnstileSiteKey="1x00000000000000000000AA" email="web@example.com" phone="(919) 555-0100" />);
  return userEvent.setup();
};

const fillRequired = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
  await user.type(screen.getByLabelText('Your name'), 'Pat Owner');
  await user.type(screen.getByLabelText('Email'), 'pat@example.com');
  await user.type(screen.getByLabelText('How can we help?'), 'Can you take on a site rebuild this winter?');
};

/** Stands in for the Google tag, which is on the page only for a visitor who allowed analytics. */
const gtag = vi.fn();

/** The key events sent to the Google tag so far, by name. */
const keyEvents = (): unknown[] => gtag.mock.calls.map(([, name]) => name as unknown);

describe('ContactForm', () => {
  beforeEach(() => {
    gtag.mockClear();
    Reflect.set(globalThis, 'gtag', gtag);
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'gtag');
  });

  it('sends its key event once the message is sent', async () => {
    vi.mocked(sendContactMessage).mockResolvedValue({ success: true });
    const user = renderForm();
    await fillRequired(user);

    await user.click(screen.getByRole('button', { name: 'Send message' }));
    await screen.findByRole('status');

    expect(keyEvents()).toEqual(['contact_form_submit']);
  });

  it('labels every input visibly', () => {
    renderForm();

    expect(
      ['Your name', 'Email', 'Phone (optional)', 'How can we help?'].map(
        (label) => screen.getByLabelText(label).tagName
      )
    ).toEqual(['INPUT', 'INPUT', 'INPUT', 'TEXTAREA']);
  });

  it('checks its own fields in the browser before the server is asked', async () => {
    const user = renderForm();

    await user.click(screen.getByRole('button', { name: 'Send message' }));
    await screen.findByText('Tell us why you are writing.');

    expect({
      invalid: screen.getByLabelText('How can we help?').getAttribute('aria-invalid'),
      called: vi.mocked(sendContactMessage).mock.calls.length,
    }).toEqual({ invalid: 'true', called: 0 });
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
});
