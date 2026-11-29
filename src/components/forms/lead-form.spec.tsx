/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';

import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { emailField, type FormState, HONEYPOT_FIELD, leadFormFields, optionalText } from '@/lib/validation/form-fields';

import { LeadForm, type LeadFormProps, LeadFormThanks } from './lead-form';

const turnstileProps: { siteKey?: string; nonce?: string; resetOn?: unknown }[] = [];

vi.mock('./turnstile', () => ({
  Turnstile: (props: { siteKey?: string; nonce?: string; resetOn?: unknown }) => {
    turnstileProps.push(props);
    return null;
  },
}));

// A form of its own, so the shell is tested through its interface alone:
// two fields, and an answer that carries one thing besides the usual.
const schema = z.object({ email: emailField, note: optionalText(40), ...leadFormFields });

type Typed = z.input<typeof schema>;

interface Answer extends FormState<'email' | 'note'> {
  ticket?: string;
}

const action = vi.fn<(previous: Answer, formData: FormData) => Promise<Answer>>();

/** Stands in for the Google tag, which is on the page only for a visitor who allowed analytics. */
const gtag = vi.fn();

const SITE_KEY = '1x00000000000000000000AA';

type Overrides = Partial<Omit<LeadFormProps<Typed, Answer>, 'children'>>;

const renderForm = (overrides: Overrides = {}): ReturnType<typeof userEvent.setup> => {
  render(
    <LeadForm
      label="Ask a question"
      schema={schema}
      action={action}
      turnstileSiteKey={SITE_KEY}
      nonce="nonce-1"
      submit={{ label: 'Ask' }}
      thanks={({ ticket }, { email }) => (
        <LeadFormThanks>
          Asked as {email}, ticket {ticket}.
        </LeadFormThanks>
      )}
      {...overrides}
    >
      {({ register, errors }) => (
        <>
          <Field label="Email" error={errors.get('email')}>
            {(control) => <Input {...control} {...register('email')} type="email" required />}
          </Field>
          <Field label="Note" optional error={errors.get('note')}>
            {(control) => <Input {...control} {...register('note')} />}
          </Field>
        </>
      )}
    </LeadForm>
  );

  return userEvent.setup();
};

const form = (): HTMLElement => screen.getByRole('form', { name: 'Ask a question' });

const submitWith = async (user: ReturnType<typeof userEvent.setup>, email: string): Promise<void> => {
  await user.type(screen.getByLabelText('Email'), email);
  await user.click(screen.getByRole('button', { name: 'Ask' }));
};

describe('LeadForm', () => {
  beforeEach(() => {
    turnstileProps.length = 0;
    action.mockResolvedValue({ success: true, ticket: 'T-1' });
    gtag.mockClear();
    Reflect.set(globalThis, 'gtag', gtag);
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'gtag');
  });

  it('names the form and posts it to the action, so a post reaches it with JavaScript off', () => {
    renderForm();

    expect(form().getAttribute('action')).toMatch(/^javascript:|^$/);
  });

  it('renders the form’s own fields inside it', () => {
    renderForm();

    expect(['Email', 'Note (optional)'].map((label) => form().contains(screen.getByLabelText(label)))).toEqual([
      true,
      true,
    ]);
  });

  it('starts the fields from what the visitor has already typed somewhere else', () => {
    renderForm({ defaultValues: { email: 'pat@example.com', note: 'Call me.' } });

    expect(screen.getAllByRole('textbox').map((input) => (input as HTMLInputElement).value)).toEqual([
      'pat@example.com',
      'Call me.',
    ]);
  });

  it('carries the honeypot, hidden from people and assistive technology', () => {
    renderForm();

    expect(form().querySelector('[aria-hidden="true"] input[tabindex="-1"]')?.getAttribute('name')).toBe(
      HONEYPOT_FIELD
    );
  });

  it('gives the Turnstile widget the site key and the nonce', () => {
    renderForm();

    expect(turnstileProps.at(-1)).toMatchObject({ siteKey: SITE_KEY, nonce: 'nonce-1' });
  });

  describe('the browser-side check', () => {
    it('shows the schema’s error, linked to its field', async () => {
      const user = renderForm();

      await submitWith(user, 'not-an-email');

      await waitFor(() =>
        expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
          'Enter an email address, like you@example.com.'
        )
      );
    });

    it('does not call the action while it fails', async () => {
      const user = renderForm();

      await submitWith(user, 'not-an-email');
      await screen.findByText('Enter an email address, like you@example.com.');

      expect(action).not.toHaveBeenCalled();
    });
  });

  it('sends the form data to the action once the check passes', async () => {
    const user = renderForm();
    await user.type(screen.getByLabelText('Note (optional)'), 'Call me.');

    await submitWith(user, 'pat@example.com');

    await waitFor(() =>
      expect(['email', 'note', HONEYPOT_FIELD].map((name) => action.mock.calls[0]?.[1].get(name))).toEqual([
        'pat@example.com',
        'Call me.',
        '',
      ])
    );
  });

  it('keeps the button from a second press while the action is answering', async () => {
    action.mockReturnValue(new Promise(() => {}));
    const user = renderForm();

    await submitWith(user, 'pat@example.com');

    await waitFor(() => expect(screen.getByRole('button', { name: 'Ask' })).toBeDisabled());
  });

  describe('once the action succeeds', () => {
    it('puts the thank-you in the form’s place, made from the answer and what was typed', async () => {
      const user = renderForm();

      await submitWith(user, 'pat@example.com');

      expect({
        thanks: (await screen.findByRole('status')).textContent,
        form: screen.queryByRole('form'),
      }).toEqual({ thanks: 'Asked as pat@example.com, ticket T-1.', form: null });
    });

    // The form the visitor was in is gone, so focus goes to what replaced it.
    it('moves focus to the thank-you', async () => {
      const user = renderForm();

      await submitWith(user, 'pat@example.com');

      expect(await screen.findByRole('status')).toHaveFocus();
    });

    // A sent form is the conversion, not a press on its button: the event
    // goes once the action has answered yes, and once only.
    it('sends the form’s key event to Google Analytics, once', async () => {
      const user = renderForm({ keyEvent: 'contact_form_submit' });

      await submitWith(user, 'pat@example.com');
      await screen.findByRole('status');

      expect(gtag.mock.calls).toEqual([['event', 'contact_form_submit', {}]]);
    });

    // The invoice's pay button is a lead form and no conversion.
    it('sends nothing for a form that names no key event', async () => {
      const user = renderForm();

      await submitWith(user, 'pat@example.com');
      await screen.findByRole('status');

      expect(gtag).not.toHaveBeenCalled();
    });
  });

  describe('when the action refuses', () => {
    beforeEach(() => {
      action.mockResolvedValue({ success: false, error: 'Too many requests from your connection.' });
    });

    it('sends no key event', async () => {
      const user = renderForm({ keyEvent: 'contact_form_submit' });

      await submitWith(user, 'pat@example.com');
      await screen.findByRole('alert');

      expect(gtag).not.toHaveBeenCalled();
    });

    it('announces the action’s error and keeps the form', async () => {
      const user = renderForm();

      await submitWith(user, 'pat@example.com');

      expect({
        alert: (await screen.findByRole('alert')).textContent,
        inside: form().contains(screen.getByRole('alert')),
        button: screen.getByRole('button', { name: 'Ask' }).tagName,
      }).toEqual({ alert: 'Too many requests from your connection.', inside: true, button: 'BUTTON' });
    });

    it('says the form’s own help after the error, in the same alert', async () => {
      const user = renderForm({ errorHelp: <a href="tel:+19195550100">Call us.</a> });

      await submitWith(user, 'pat@example.com');

      expect((await screen.findByRole('alert')).textContent).toBe('Too many requests from your connection. Call us.');
    });

    it('shows field errors the action returns, linked to their fields', async () => {
      action.mockResolvedValue({
        success: false,
        error: 'Check the highlighted fields.',
        fieldErrors: { note: 'Keep this under 40 characters.' },
      });
      const user = renderForm();

      await submitWith(user, 'pat@example.com');

      await waitFor(() =>
        expect(screen.getByLabelText('Note (optional)')).toHaveAccessibleDescription('Keep this under 40 characters.')
      );
    });

    // Cloudflare redeems a token once, so the one this answer was checked with is spent.
    it('hands the widget each answer, so a retry carries a fresh token', async () => {
      const answer = { success: false, error: 'Something went wrong.' };
      action.mockResolvedValue(answer);
      const user = renderForm();

      await submitWith(user, 'pat@example.com');
      await screen.findByRole('alert');

      expect(turnstileProps.at(-1)?.resetOn).toBe(answer);
    });
  });

  it('shows no alert, and none of the form’s help, before the action has refused anything', () => {
    renderForm({ errorHelp: 'Call us.' });

    expect({ alert: screen.queryByRole('alert'), help: screen.queryByText('Call us.') }).toEqual({
      alert: null,
      help: null,
    });
  });

  it('puts the form’s intro first, above the alert and the fields', async () => {
    action.mockResolvedValue({ success: false, error: 'Something went wrong.' });
    const user = renderForm({ intro: <p>What sending this gets you.</p> });

    await submitWith(user, 'pat@example.com');
    await screen.findByRole('alert');

    expect([...form().children].slice(0, 2).map((child) => child.textContent)).toEqual([
      'What sending this gets you.',
      'Something went wrong.',
    ]);
  });

  describe('what stands beside the form', () => {
    const beside: Overrides['beside'] = ({ error }, { email }) => <aside data-error={error ?? ''} data-email={email} />;

    // A form never nests, so a dialog that holds another form goes here.
    it('is rendered next to the form element, never inside it', () => {
      renderForm({ beside });

      expect({
        there: screen.getByRole('complementary').tagName,
        inside: form().contains(screen.getByRole('complementary')),
      }).toEqual({ there: 'ASIDE', inside: false });
    });

    it('is handed the action’s answer and what is typed', async () => {
      action.mockResolvedValue({ success: false, error: 'Audits are full.' });
      const user = renderForm({ beside });

      await submitWith(user, 'pat@example.com');
      await screen.findByRole('alert');

      expect([
        screen.getByRole('complementary').getAttribute('data-error'),
        screen.getByRole('complementary').getAttribute('data-email'),
      ]).toEqual(['Audits are full.', 'pat@example.com']);
    });

    it('goes with the form once the action succeeds', async () => {
      const user = renderForm({ beside });

      await submitWith(user, 'pat@example.com');
      await screen.findByRole('status');

      expect(screen.queryByRole('complementary')).toBeNull();
    });
  });

  describe('how a form looks', () => {
    it('lays the form out as a column, with the form’s own gap and width', () => {
      renderForm({ className: 'max-w-xl gap-6' });

      expect(form()).toHaveClass('flex', 'flex-col', 'max-w-xl', 'gap-6');
    });

    it('draws the submit button in the size and variant the form names', () => {
      renderForm({ submit: { label: 'Ask', size: 'lg', variant: 'audit' } });

      expect(screen.getByRole('button', { name: 'Ask' })).toHaveClass('bg-orange', 'min-h-13');
    });

    it('draws the default button otherwise', () => {
      renderForm();

      expect(screen.getByRole('button', { name: 'Ask' })).toHaveClass('bg-accent', 'min-h-12');
    });
  });
});

describe('LeadFormThanks', () => {
  it('is a status with the form’s own padding', () => {
    render(<LeadFormThanks className="p-5">Thanks.</LeadFormThanks>);

    expect(screen.getByRole('status')).toHaveClass('bg-tint', 'p-5');
  });
});
