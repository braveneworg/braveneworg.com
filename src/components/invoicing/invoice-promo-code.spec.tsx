/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { useRouter } from 'next/navigation';

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { applyInvoicePromoCode } from '@/lib/actions/invoice-payment';

import { InvoicePromoCode } from './invoice-promo-code';

vi.mock('next/navigation', () => ({ useRouter: vi.fn() }));
vi.mock('@/lib/actions/invoice-payment', () => ({ applyInvoicePromoCode: vi.fn() }));

const TOKEN = 'a'.repeat(64);
const refresh = vi.fn();

const renderField = (): ReturnType<typeof userEvent.setup> => {
  render(<InvoicePromoCode token={TOKEN} />);

  return userEvent.setup();
};

const field = (): HTMLInputElement => screen.getByLabelText('Promo code (optional)');

describe('InvoicePromoCode', () => {
  beforeEach(() => {
    vi.mocked(useRouter).mockReturnValue({ refresh } as unknown as ReturnType<typeof useRouter>);
    vi.mocked(applyInvoicePromoCode).mockResolvedValue({ success: true });
  });

  // Unlike the audit form's Apply, this one is no preview: the client is told before they press it.
  it('says that a code, once applied, stays on the invoice', () => {
    renderField();

    expect(screen.getByText('Once applied, a code stays on this invoice and cannot be changed for another.').id).toBe(
      field().getAttribute('aria-describedby')
    );
  });

  it('applies what was typed to the invoice behind the token', async () => {
    const user = renderField();

    await user.type(field(), ' tw-kwt mc ');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(vi.mocked(applyInvoicePromoCode).mock.calls[0]).toEqual([TOKEN, 'tw-kwt mc']);
  });

  // The invoice, its discount and the pay button's amount are the server's to draw.
  it('has the page drawn again once the code is taken', async () => {
    const user = renderField();

    await user.type(field(), 'TWKWTMC');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  });

  it('applies on Enter', async () => {
    const user = renderField();

    await user.type(field(), 'TWKWTMC{Enter}');

    await waitFor(() => expect(vi.mocked(applyInvoicePromoCode).mock.calls.length).toBe(1));
  });

  it('shows the server’s reason beside the field when the code is not taken, and draws nothing again', async () => {
    vi.mocked(applyInvoicePromoCode).mockResolvedValue({ success: false, error: 'That code is not valid.' });
    const user = renderField();

    await user.type(field(), 'FFKWTMC');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect({
      error: (await screen.findByText('That code is not valid.')).tagName,
      invalid: field().getAttribute('aria-invalid'),
      refreshed: refresh.mock.calls.length,
    }).toEqual({ error: 'P', invalid: 'true', refreshed: 0 });
  });

  it('asks for a code, without calling the server, when Apply is pressed on an empty field', async () => {
    const user = renderField();

    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect({
      error: screen.getByText('Enter a code to apply.').tagName,
      called: vi.mocked(applyInvoicePromoCode).mock.calls.length,
    }).toEqual({ error: 'P', called: 0 });
  });

  it('clears the error as soon as the code is edited', async () => {
    vi.mocked(applyInvoicePromoCode).mockResolvedValue({ success: false, error: 'That code is not valid.' });
    const user = renderField();

    await user.type(field(), 'FFKWTMC');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    await screen.findByText('That code is not valid.');
    await user.type(field(), 'X');

    expect(screen.queryByText('That code is not valid.')).toBeNull();
  });

  it('is shown in capitals and left alone by autofill and spell check', () => {
    renderField();

    expect({
      upper: field().classList.contains('uppercase'),
      autoComplete: field().getAttribute('autocomplete'),
      spellCheck: field().getAttribute('spellcheck'),
    }).toEqual({ upper: true, autoComplete: 'off', spellCheck: 'false' });
  });
});
