/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { joinWaitlist } from '@/lib/actions/join-waitlist';

import { WaitlistForm } from './waitlist-form';

vi.mock('@/lib/actions/join-waitlist', () => ({ joinWaitlist: vi.fn() }));
// The widget is the shell's; `lead-form.spec.tsx` holds what the shell does with it.
vi.mock('./turnstile', () => ({ Turnstile: () => null }));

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

/** Stands in for the Google tag, which is on the page only for a visitor who allowed analytics. */
const gtag = vi.fn();

/** The key events sent to the Google tag so far, by name. */
const keyEvents = (): unknown[] => gtag.mock.calls.map(([, name]) => name as unknown);

describe('WaitlistForm', () => {
  beforeEach(() => {
    gtag.mockClear();
    Reflect.set(globalThis, 'gtag', gtag);
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'gtag');
  });

  it('sends its key event once the entry is stored', async () => {
    vi.mocked(joinWaitlist).mockResolvedValue({ success: true });
    const user = renderForm();

    await submitWith(user, 'pat@example.com');
    await screen.findByRole('status');

    expect(keyEvents()).toEqual(['waitlist_signup']);
  });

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

  // A visitor refused by the audit form has typed both already.
  it('starts with the email and the phone it is handed', () => {
    renderForm({ email: 'pat@example.com', phone: '(919) 555-0100' });

    expect(screen.getAllByRole('textbox').map((input) => (input as HTMLInputElement).value)).toEqual([
      'pat@example.com',
      '(919) 555-0100',
    ]);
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
});
