/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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

const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const PLAIN_HTTP = /^http:/i;

/**
 * `"ncpsweb.com"` → `"https://ncpsweb.com"`. Adds a missing scheme, upgrades
 * `http:`, and refuses anything that is not a public web address.
 */
export const toHttpsUrl = (value: string): string | null => {
  const withScheme = HAS_SCHEME.test(value) ? value.replace(PLAIN_HTTP, 'https:') : `https://${value}`;

  if (!URL.canParse(withScheme)) {
    return null;
  }

  const url = new URL(withScheme);

  if (url.protocol !== 'https:' || !url.hostname.includes('.')) {
    return null;
  }

  return url.pathname === '/' && !url.search && !url.hash ? url.origin : url.toString();
};

/** A website address the visitor must give, normalised by `toHttpsUrl`. */
export const requiredWebsite = (message: string): z.ZodType<string, string> =>
  z
    .string()
    .trim()
    .transform((value, context) => {
      const url = toHttpsUrl(value);

      if (url === null) {
        context.addIssue({ code: 'custom', message });
        return z.NEVER;
      }

      return url;
    });

/** A website address the visitor may leave out. One that is given is normalised as a required one is. */
export const optionalWebsite = (message: string): z.ZodType<string | undefined, string | undefined> =>
  z
    .string()
    .trim()
    .optional()
    .transform((value, context) => {
      if (!value) {
        return undefined;
      }

      const url = toHttpsUrl(value);

      if (url === null) {
        context.addIssue({ code: 'custom', message });
        return z.NEVER;
      }

      return url;
    });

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

/**
 * Where a lead came from: the UTM parameters of the landing URL and the
 * referrer, which the form's page puts in hidden fields. A form that keeps
 * them spreads these into its schema.
 */
export const leadSourceFields = {
  utm_source: optionalText(200),
  utm_medium: optionalText(200),
  utm_campaign: optionalText(200),
  utm_term: optionalText(200),
  utm_content: optionalText(200),
  referrer: optionalText(500),
};

/** UTM parameters and referrer, as a form's page passes them to the form. */
export type LeadSource = Partial<Record<keyof typeof leadSourceFields, string>>;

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
