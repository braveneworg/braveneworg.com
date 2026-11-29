/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';

import { applyPromoCode } from '@/lib/actions/apply-promo-code';

import { PromoCodeField } from './promo-code-field';

vi.mock('@/lib/actions/apply-promo-code', () => ({ applyPromoCode: vi.fn() }));

const QUOTE = { code: 'EAKWTMC', percent: 33, amount: 167.5 };

type FieldProps = Omit<Parameters<typeof PromoCodeField>[0], 'registration'>;

/** The field inside a form, registered the way the audit form registers it. */
const Harness = (props: Partial<FieldProps>) => {
  const { register } = useForm<{ promoCode?: string }>();
  const submitted = vi.fn();

  return (
    <form onSubmit={submitted} aria-label="Harness">
      <PromoCodeField amount={250} onRequestCode={vi.fn()} {...props} registration={register('promoCode')} />
    </form>
  );
};

const renderField = (props: Partial<FieldProps> = {}): ReturnType<typeof userEvent.setup> => {
  render(<Harness {...props} />);
  return userEvent.setup();
};

const apply = async (user: ReturnType<typeof userEvent.setup>, code: string): Promise<void> => {
  await user.type(screen.getByLabelText('Promo code (optional)'), code);
  await user.click(screen.getByRole('button', { name: 'Apply' }));
};

describe('PromoCodeField', () => {
  it('shows the full price before a code is applied', () => {
    renderField();

    expect(screen.getByRole('status')).toHaveTextContent('$250 for the audit');
  });

  it('labels the input and keeps the Apply button out of the submit path', () => {
    renderField();

    expect({
      input: screen.getByLabelText('Promo code (optional)').getAttribute('name'),
      apply: screen.getByRole('button', { name: 'Apply' }).getAttribute('type'),
    }).toEqual({ input: 'promoCode', apply: 'button' });
  });

  it('shows the discounted price, the code and the percent once a code is applied', async () => {
    vi.mocked(applyPromoCode).mockResolvedValue({ success: true, quote: QUOTE });
    const user = renderField();

    await apply(user, 'ea kwt mc');

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('$167.50 with EAKWTMC, 33% off'));
  });

  it('sends what was typed to the server, which reads it however it is spelled', async () => {
    vi.mocked(applyPromoCode).mockResolvedValue({ success: true, quote: QUOTE });
    const user = renderField();

    await apply(user, 'ea kwt mc');

    await waitFor(() => expect(applyPromoCode).toHaveBeenCalledWith('ea kwt mc'));
  });

  it('shows the full price again as soon as the code changes', async () => {
    vi.mocked(applyPromoCode).mockResolvedValue({ success: true, quote: QUOTE });
    const user = renderField();
    await apply(user, 'EAKWTMC');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('with EAKWTMC'));

    await user.type(screen.getByLabelText('Promo code (optional)'), 'X');

    expect(screen.getByRole('status')).toHaveTextContent('$250 for the audit');
  });

  // The code email says "press Apply, and the price updates before you send
  // the request"; Enter in the input must do that, not send the request.
  it('applies on Enter instead of submitting the form', async () => {
    vi.mocked(applyPromoCode).mockResolvedValue({ success: true, quote: QUOTE });
    const user = renderField();
    const submitted = vi.fn((event: Event) => event.preventDefault());
    screen.getByRole('form', { name: 'Harness' }).addEventListener('submit', submitted);

    await user.type(screen.getByLabelText('Promo code (optional)'), 'EAKWTMC{Enter}');

    await waitFor(() => expect(applyPromoCode).toHaveBeenCalledWith('EAKWTMC'));
    expect(submitted).not.toHaveBeenCalled();
  });

  it('shows the server’s answer beside the field when a code is refused', async () => {
    vi.mocked(applyPromoCode).mockResolvedValue({ success: false, error: 'That code is not valid.' });
    const user = renderField();

    await apply(user, 'FREE50');

    await waitFor(() =>
      expect(screen.getByLabelText('Promo code (optional)')).toHaveAccessibleDescription(
        expect.stringContaining('That code is not valid.')
      )
    );
  });

  it('asks for a code before calling the server', async () => {
    const user = renderField();

    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect({
      called: vi.mocked(applyPromoCode).mock.calls.length,
      description: screen.getByLabelText('Promo code (optional)').getAttribute('aria-describedby'),
    }).toMatchObject({ called: 0 });
    expect(screen.getByText('Enter a code to apply.')).toBeInTheDocument();
  });

  it('shows a field error from the parent, such as the server’s at submission', () => {
    renderField({ error: 'That code is not valid.' });

    expect(screen.getByLabelText('Promo code (optional)')).toHaveAccessibleDescription(
      expect.stringContaining('That code is not valid.')
    );
  });

  // Decision: the "Request one" link opens the modal; once a code is applied
  // the line goes, since the visitor has one.
  it('offers to request a code, and opens the modal through its owner', async () => {
    const onRequestCode = vi.fn();
    const user = renderField({ onRequestCode });

    await user.click(screen.getByRole('button', { name: 'Request one' }));

    expect({ text: screen.getByText(/Don’t have a promo code\?/).textContent, opened: onRequestCode }).toMatchObject({
      text: 'Don’t have a promo code? Request one',
    });
    expect(onRequestCode).toHaveBeenCalledOnce();
  });

  it('drops the request line once a code is applied', async () => {
    vi.mocked(applyPromoCode).mockResolvedValue({ success: true, quote: QUOTE });
    const user = renderField();

    await apply(user, 'EAKWTMC');

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Request one' })).toBeNull());
  });
});
