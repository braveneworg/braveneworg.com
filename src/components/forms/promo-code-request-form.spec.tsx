/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { requestPromoCode } from '@/lib/actions/request-promo-code';

import { PromoCodeRequestForm } from './promo-code-request-form';

vi.mock('@/lib/actions/request-promo-code', () => ({ requestPromoCode: vi.fn() }));
// The widget is the shell's; `lead-form.spec.tsx` holds what the shell does with it.
vi.mock('./turnstile', () => ({ Turnstile: () => null }));

const renderForm = (): ReturnType<typeof userEvent.setup> => {
  render(<PromoCodeRequestForm turnstileSiteKey="1x00000000000000000000AA" />);
  return userEvent.setup();
};

const submitWith = async (user: ReturnType<typeof userEvent.setup>, email: string): Promise<void> => {
  await user.type(screen.getByLabelText('Email'), email);
  await user.click(screen.getByRole('button', { name: 'Email me a code' }));
};

/** Stands in for the Google tag, which is on the page only for a visitor who allowed analytics. */
const gtag = vi.fn();

/** The key events sent to the Google tag so far, by name. */
const keyEvents = (): unknown[] => gtag.mock.calls.map(([, name]) => name as unknown);

describe('PromoCodeRequestForm', () => {
  beforeEach(() => {
    gtag.mockClear();
    Reflect.set(globalThis, 'gtag', gtag);
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'gtag');
  });

  it('sends its key event once the code is sent', async () => {
    vi.mocked(requestPromoCode).mockResolvedValue({ success: true });
    const user = renderForm();

    await submitWith(user, 'pat@example.com');
    await screen.findByRole('status');

    expect(keyEvents()).toEqual(['promo_code_request']);
  });

  it('asks for an email address and nothing else', () => {
    renderForm();

    expect(screen.getAllByRole('textbox').map((input) => input.getAttribute('name'))).toEqual(['email']);
  });

  it('explains what will happen', () => {
    renderForm();

    expect(screen.getByText('We’ll email you a code for a discount off the website audit.')).toBeInTheDocument();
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
});
