import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { submitAuditRequest } from '@/lib/actions/submit-audit-request';

import { AuditForm } from './audit-form';

vi.mock('@/lib/actions/submit-audit-request', () => ({ submitAuditRequest: vi.fn() }));
vi.mock('./turnstile', () => ({ Turnstile: () => null }));

const SOURCE = { utm_source: 'google', referrer: 'https://google.com/' };

const renderForm = (): ReturnType<typeof userEvent.setup> => {
  render(<AuditForm source={SOURCE} turnstileSiteKey="1x00000000000000000000AA" />);
  return userEvent.setup();
};

const fillRequired = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
  await user.type(screen.getByLabelText('Business name'), 'North Carolina Pro Services');
  await user.type(screen.getByLabelText('Website'), 'ncpsweb.com');
  await user.type(screen.getByLabelText('Your name'), 'Pat Owner');
  await user.type(screen.getByLabelText('Email'), 'pat@example.com');
};

describe('AuditForm', () => {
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

    await user.click(screen.getByRole('button', { name: 'Get a free website audit' }));

    expect(await screen.findByLabelText('Business name')).toHaveAccessibleDescription('Enter your business name.');
  });

  it('does not call the server while the browser-side check fails', async () => {
    const user = renderForm();

    await user.click(screen.getByRole('button', { name: 'Get a free website audit' }));
    await screen.findByText('Enter your business name.');

    expect(submitAuditRequest).not.toHaveBeenCalled();
  });

  it('submits valid input to the server action', async () => {
    vi.mocked(submitAuditRequest).mockResolvedValue({ success: true });
    const user = renderForm();
    await fillRequired(user);

    await user.click(screen.getByRole('button', { name: 'Get a free website audit' }));

    await waitFor(() => expect(submitAuditRequest).toHaveBeenCalledOnce());
  });

  it('thanks the visitor once the request is in', async () => {
    vi.mocked(submitAuditRequest).mockResolvedValue({ success: true });
    const user = renderForm();
    await fillRequired(user);

    await user.click(screen.getByRole('button', { name: 'Get a free website audit' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      "Thanks. We'll send a recorded video of your site within 2 business days."
    );
  });

  it('shows field errors the server returns, linked to their fields', async () => {
    vi.mocked(submitAuditRequest).mockResolvedValue({
      success: false,
      error: 'Check the highlighted fields.',
      fieldErrors: { email: 'Enter an email address, like you@example.com.' },
    });
    const user = renderForm();
    await fillRequired(user);

    await user.click(screen.getByRole('button', { name: 'Get a free website audit' }));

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

    await user.click(screen.getByRole('button', { name: 'Get a free website audit' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.');
  });
});
