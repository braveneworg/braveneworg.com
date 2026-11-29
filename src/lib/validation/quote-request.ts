/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { z } from 'zod';

import {
  emailField,
  type FormState,
  leadFormFields,
  leadSourceFields,
  optionalText,
  optionalWebsite,
  requiredText,
} from './form-fields';

const NAME_MAX = 100;

/** The most words the message may hold. The form counts toward it as the visitor types. */
export const QUOTE_MESSAGE_MAX_WORDS = 1500;

/**
 * A ceiling on the message whatever its word count: a "word" is any run of
 * non-whitespace, so without one a single run of any length would pass.
 */
const MESSAGE_MAX_CHARACTERS = 20_000;

const TOO_MANY_WORDS = `Shorten this to ${QUOTE_MESSAGE_MAX_WORDS.toLocaleString('en-US')} words or fewer.`;

/** How many words a text holds: its runs of non-whitespace. The form's counter and the schema count alike. */
export const countWords = (text: string): number => text.split(/\s+/).filter(Boolean).length;

/**
 * A form post carries a textarea's line breaks as CR LF, and the browser-side
 * check reads them as LF. Every break becomes one LF, so both checks measure
 * the same text, and the admin and the owner's email show what was typed.
 */
const toLineFeeds = (text: string): string => text.replace(/\r\n?/g, '\n');

/** One schema for the browser-side check and the server action. */
export const quoteRequestSchema = z.object({
  firstName: requiredText('Enter your first name.', NAME_MAX),
  lastName: requiredText('Enter your last name.', NAME_MAX),
  phone: optionalText(40),
  email: emailField,
  website: optionalWebsite('Enter a website address, like example.com, or leave this empty.'),
  message: z
    .string()
    .transform(toLineFeeds)
    .pipe(
      requiredText('Tell us what you want for your website.', MESSAGE_MAX_CHARACTERS).refine(
        (value) => countWords(value) <= QUOTE_MESSAGE_MAX_WORDS,
        TOO_MANY_WORDS
      )
    ),
  ...leadFormFields,
  ...leadSourceFields,
});

export type QuoteRequestInput = z.input<typeof quoteRequestSchema>;
export type QuoteRequestSubmission = z.output<typeof quoteRequestSchema>;

/** The fields the form shows, so only their errors are returned to it. */
export const QUOTE_FIELDS = ['firstName', 'lastName', 'phone', 'email', 'website', 'message'] as const;

export type QuoteField = (typeof QUOTE_FIELDS)[number];

/** What the server action returns to the form. */
export type QuoteFormState = FormState<QuoteField>;

/** The fields of a stored quote request that the owner's email shows. */
export interface QuoteEmailRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  website?: string | null;
  message: string;
}
