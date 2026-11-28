/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { submitQuoteRequest } from '@/lib/actions/submit-quote-request';

import { QuoteForm } from './quote-form';

vi.mock('@/lib/actions/submit-quote-request', () => ({ submitQuoteRequest: vi.fn() }));
// The widget is the shell's; `lead-form.spec.tsx` holds what the shell does with it.
vi.mock('./turnstile', () => ({ Turnstile: () => null }));

const MESSAGE_LABEL = 'How may we assist you?';
const HINT = 'Provide as much detail as possible, and we will be in touch soon!';

const renderForm = (): ReturnType<typeof userEvent.setup> => {
  render(
    <QuoteForm
      source={{ utm_source: 'google', referrer: 'https://google.com/' }}
      turnstileSiteKey="1x00000000000000000000AA"
      email="web@example.com"
      phone="(919) 555-0100"
    />
  );
  return userEvent.setup();
};

const message = (): HTMLTextAreaElement => screen.getByLabelText<HTMLTextAreaElement>(MESSAGE_LABEL);

/** Sets the message in one step, as a paste does: a long text typed key by key would take the test minutes. */
const writeMessage = (text: string): void => {
  fireEvent.change(message(), { target: { value: text } });
};

/** `count` words, each one letter, a space between them. */
const words = (count: number): string => Array.from({ length: count }, () => 'w').join(' ');

const fillRequired = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
  await user.type(screen.getByLabelText('First name'), 'Pat');
  await user.type(screen.getByLabelText('Last name'), 'Owner');
  await user.type(screen.getByLabelText('Email'), 'pat@example.com');
  await user.type(message(), 'A booking page for my salon.');
};

const send = (user: ReturnType<typeof userEvent.setup>): Promise<void> =>
  user.click(screen.getByRole('button', { name: 'Send request' }));

/** Stands in for the Google tag, which is on the page only for a visitor who allowed analytics. */
const gtag = vi.fn();

/** The key events sent to the Google tag so far, by name. */
const keyEvents = (): unknown[] => gtag.mock.calls.map(([, name]) => name as unknown);

describe('QuoteForm', () => {
  beforeEach(() => {
    gtag.mockClear();
    Reflect.set(globalThis, 'gtag', gtag);
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'gtag');
  });

  it('sends its key event once the request is in', async () => {
    vi.mocked(submitQuoteRequest).mockResolvedValue({ success: true });
    const user = renderForm();
    await fillRequired(user);

    await send(user);
    await screen.findByRole('status');

    expect(keyEvents()).toEqual(['quote_request_submit']);
  });

  it('labels every input visibly, in the order the owner set', () => {
    renderForm();

    expect(
      within(screen.getByRole('form', { name: 'Request a quote' }))
        .getAllByRole<HTMLInputElement>('textbox')
        .map((input) => [input.tagName, input.labels?.[0]?.textContent])
    ).toEqual([
      ['INPUT', 'First name'],
      ['INPUT', 'Last name'],
      ['INPUT', 'Phone (optional)'],
      ['INPUT', 'Email'],
      ['INPUT', 'Existing website (optional)'],
      ['TEXTAREA', MESSAGE_LABEL],
    ]);
  });

  it('says under the message’s label how much to write', () => {
    renderForm();

    expect(message()).toHaveAccessibleDescription(expect.stringContaining(HINT));
  });

  it('carries where the visitor came from in hidden fields', () => {
    renderForm();

    expect(
      [...screen.getByRole('form').querySelectorAll<HTMLInputElement>('input[type="hidden"]')].map(
        ({ name, value }) => [name, value]
      )
    ).toEqual([
      ['utm_source', 'google'],
      ['referrer', 'https://google.com/'],
    ]);
  });

  it('checks its own fields in the browser before the server is asked', async () => {
    const user = renderForm();

    await send(user);
    await screen.findByText('Tell us what you want for your website.');

    expect({
      invalid: message().getAttribute('aria-invalid'),
      called: vi.mocked(submitQuoteRequest).mock.calls.length,
    }).toEqual({ invalid: 'true', called: 0 });
  });

  it('submits valid input to the server action', async () => {
    vi.mocked(submitQuoteRequest).mockResolvedValue({ success: true });
    const user = renderForm();
    await fillRequired(user);

    await send(user);

    await waitFor(() => expect(submitQuoteRequest).toHaveBeenCalledOnce());
  });

  // Owner rule: orange is the audit button and the marks. This button is the accent blue.
  it('sends with the accent button, never the orange one', () => {
    renderForm();

    const button = screen.getByRole('button', { name: 'Send request' });

    expect([button.classList.contains('bg-accent'), button.classList.contains('bg-orange')]).toEqual([true, false]);
  });

  // The copy promises "soon" and no more: the owner has committed to no reply time.
  it('thanks the visitor once the request is in', async () => {
    vi.mocked(submitQuoteRequest).mockResolvedValue({ success: true });
    const user = renderForm();
    await fillRequired(user);

    await send(user);

    expect(await screen.findByText('Thanks. We have your request and will be in touch soon.')).toHaveRole('status');
  });

  it('announces a form-level error with the email and phone as the way around it', async () => {
    vi.mocked(submitQuoteRequest).mockResolvedValue({
      success: false,
      error: 'Something went wrong and your request was not sent.',
    });
    const user = renderForm();
    await fillRequired(user);

    await send(user);

    const alert = await screen.findByRole('alert');

    expect({
      text: alert.textContent,
      email: within(alert).getByRole('link', { name: 'web@example.com' }).getAttribute('href'),
      phone: within(alert).getByRole('link', { name: '(919) 555-0100' }).getAttribute('href'),
    }).toEqual({
      text: 'Something went wrong and your request was not sent. You can also email web@example.com or call (919) 555-0100.',
      email: 'mailto:web@example.com',
      phone: 'tel:+19195550100',
    });
  });
});

describe('QuoteForm word counter', () => {
  const counter = (): HTMLElement => screen.getByText(/ of 1,500 words$/);

  it('starts at nothing of 1,500', () => {
    renderForm();

    expect(counter()).toHaveTextContent('0 of 1,500 words');
  });

  it('counts as the visitor types', async () => {
    const user = renderForm();

    await user.type(message(), 'A  new site,\nplease');

    expect(counter()).toHaveTextContent('4 of 1,500 words');
  });

  it('is tied to the message, so a screen reader reads the count with the field', () => {
    renderForm();

    expect(message().getAttribute('aria-describedby')?.split(' ')).toContain(counter().id);
  });

  // Decision: typing and pasting are never blocked. Past the limit the count says so and sending is refused.
  it('keeps every word of a message past the limit', () => {
    renderForm();

    writeMessage(words(1501));

    expect({ kept: message().value.split(' ').length, counter: counter().textContent }).toEqual({
      kept: 1501,
      counter: '1,501 of 1,500 words',
    });
  });

  it('turns to the error style past the limit, and back within it', () => {
    renderForm();
    const before = counter().classList.contains('text-red-700');
    writeMessage(words(1501));
    const past = counter().classList.contains('text-red-700');
    writeMessage(words(1500));

    expect([before, past, counter().classList.contains('text-red-700')]).toEqual([false, true, false]);
  });

  it('refuses to send a message past the limit, and says to shorten it', async () => {
    const user = renderForm();
    await fillRequired(user);
    writeMessage(words(1501));

    await send(user);

    expect({
      error: (await screen.findByText('Shorten this to 1,500 words or fewer.')).tagName,
      called: vi.mocked(submitQuoteRequest).mock.calls.length,
    }).toEqual({ error: 'P', called: 0 });
  });

  // Decision: the count is announced on its own only when the limit is crossed, never on each key.
  describe('announcement', () => {
    const announced = (): string | null => screen.getByRole('status').textContent;

    it('says nothing while the message is within the limit', () => {
      renderForm();

      writeMessage(words(1500));

      expect(announced()).toBe('');
    });

    it('says the message is over the limit when it crosses it', () => {
      renderForm();

      writeMessage(words(1501));

      expect(announced()).toBe('Over the limit of 1,500 words.');
    });

    it('says the same thing however far past the limit, so it is read once', () => {
      renderForm();
      writeMessage(words(1501));
      const first = announced();

      writeMessage(words(1600));

      expect(announced()).toBe(first);
    });

    it('says the message is back within the limit when it crosses back', () => {
      renderForm();
      writeMessage(words(1501));

      writeMessage(words(1499));

      expect(announced()).toBe('Back within the limit of 1,500 words.');
    });

    it('is not shown, only read', () => {
      renderForm();

      expect(screen.getByRole('status')).toHaveClass('sr-only');
    });
  });
});
