import { z } from 'zod';

import { TURNSTILE_TOKEN_FIELD } from '@/lib/turnstile';

// These schemas also run in the browser. Zod 4 probes `new Function('')` to
// decide whether to compile parsers, and the site's nonce CSP refuses eval, so
// every page that loaded a schema logged a CSP violation (and Lighthouse
// marked best-practices down). Jitless parsing never probes.
z.config({ jitless: true });

/**
 * The honeypot: a field hidden from people and assistive technology that only
 * a bot fills in. Named so browser autofill leaves it alone. One name for every
 * form, so the lead gate recognises a filled honeypot without being told.
 */
export const HONEYPOT_FIELD = 'fax_number';

export const requiredText = (message: string, max: number): z.ZodString =>
  z.string().trim().min(1, message).max(max, `Keep this under ${max} characters.`);

export const optionalText = (max: number): z.ZodType<string | undefined, string | undefined> =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters.`)
    .optional()
    .transform((value) => value || undefined);

export const emailField = z
  .string()
  .trim()
  .pipe(z.email({ error: 'Enter an email address, like you@example.com.' }));

/** Valid only when empty: a value means a bot filled the form. */
export const honeypotField = z.string().max(0).optional();

/** Optional: the widget never runs with JavaScript off, and the gate decides what that means. */
export const turnstileTokenField = optionalText(4096);

/** The fields every lead form carries besides its own. */
export const leadFormFields = {
  [HONEYPOT_FIELD]: honeypotField,
  [TURNSTILE_TOKEN_FIELD]: turnstileTokenField,
};

/** What a lead form's Server Action returns to the form. */
export interface FormState<TField extends string> {
  success: boolean;
  error?: string;
  fieldErrors?: Partial<Record<TField, string>>;
}

/**
 * A form that has not been sent: nothing to thank for and nothing to
 * announce. Every lead form starts here, so whatever a form's state adds to
 * `FormState` is optional.
 */
export const FORM_IDLE: FormState<never> = { success: false };
