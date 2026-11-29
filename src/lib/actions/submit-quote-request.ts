/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use server';

import { receiveSubmission } from '@/lib/lead-gate';
import { logger } from '@/lib/logger';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { type NewQuoteRequest, QuoteRequestsRepository } from '@/lib/repositories/QuoteRequestsRepository';
import { EmailService } from '@/lib/services/EmailService';
import {
  QUOTE_FIELDS,
  type QuoteFormState,
  quoteRequestSchema,
  type QuoteRequestSubmission,
} from '@/lib/validation/quote-request';

const NOT_SENT = 'Something went wrong and your request was not sent.';

/**
 * Refused without a token, like a contact message: a script must not be able
 * to fill the owner's list or inbox. The messages leave out "call us"
 * because the form appends the public email and the phone number itself.
 */
const GATE = {
  schema: quoteRequestSchema,
  fields: QUOTE_FIELDS,
  unverified: 'refuse',
  messages: {
    tooMany: 'Too many requests from your connection. Please try again in a few minutes.',
    notAPerson: 'We could not confirm the request came from a person. Turn on JavaScript and try again.',
  },
} as const;

const toRequest = ({
  firstName,
  lastName,
  email,
  phone,
  website,
  message,
  utm_source,
  utm_medium,
  utm_campaign,
  utm_term,
  utm_content,
  referrer,
}: QuoteRequestSubmission): NewQuoteRequest => ({
  firstName,
  lastName,
  email,
  phone,
  website,
  message,
  source: { utm_source, utm_medium, utm_campaign, utm_term, utm_content, referrer },
  status: 'new',
});

/**
 * The quote form's action. The lead gate parses, checks the honeypot, the
 * rate limit and Turnstile; what is left is the request and one email, to
 * the owner at the public email from Site settings. The stored request is
 * the truth: if the email fails it is logged and the visitor still succeeds,
 * because the owner sees the request in the admin. The requester is sent
 * nothing; the owner replies to every request by hand.
 */
export const submitQuoteRequest = async (_previous: QuoteFormState, formData: FormData): Promise<QuoteFormState> => {
  try {
    const outcome = await receiveSubmission(formData, GATE);

    if (outcome.kind === 'answered') {
      return outcome.state;
    }

    const request = await QuoteRequestsRepository.create(toRequest(outcome.data));

    try {
      const { email: publicEmail } = await GlobalsRepository.siteSettings();

      await EmailService.sendQuoteRequest(request, { to: publicEmail });
    } catch (error) {
      logger.error('Quote request stored, but the owner was not told', { err: error, quoteRequestId: request.id });
    }

    return { success: true };
  } catch (error) {
    logger.error('Quote request not stored', { err: error });

    return { success: false, error: NOT_SENT };
  }
};
