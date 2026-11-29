/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use server';

import { receiveSubmission } from '@/lib/lead-gate';
import { logger } from '@/lib/logger';
import { EmailService } from '@/lib/services/EmailService';
import {
  CONTACT_FIELDS,
  type ContactFormState,
  type ContactMessage,
  contactMessageSchema,
  type ContactMessageSubmission,
} from '@/lib/validation/contact-message';

const NOT_SENT = 'Something went wrong and your message was not sent.';

/**
 * Unlike an audit request, a message without a token is refused: nothing is
 * stored for the owner to judge later, so an unverified message would reach
 * the inbox with no gate but the honeypot. The messages leave out "call us"
 * because the form appends the email and phone itself.
 */
const GATE = {
  schema: contactMessageSchema,
  fields: CONTACT_FIELDS,
  unverified: 'refuse',
  messages: {
    tooMany: 'Too many messages from your connection. Please try again in a few minutes.',
    notAPerson: 'We could not confirm the message came from a person. Turn on JavaScript and try again.',
  },
} as const;

const toMessage = ({ name, email, phone, message }: ContactMessageSubmission): ContactMessage => ({
  name,
  email,
  ...(phone ? { phone } : {}),
  message,
});

/**
 * The contact form's action. The lead gate parses, checks the honeypot, the
 * rate limit and Turnstile; what is left is the email. The email is the only
 * delivery, so a failed send is reported to the visitor as such, and the
 * message is logged so the lead can be recovered.
 */
export const sendContactMessage = async (
  _previous: ContactFormState,
  formData: FormData
): Promise<ContactFormState> => {
  let message: ContactMessage | undefined;

  try {
    const outcome = await receiveSubmission(formData, GATE);

    if (outcome.kind === 'answered') {
      return outcome.state;
    }

    message = toMessage(outcome.data);
    await EmailService.sendContactMessage(message);

    return { success: true };
  } catch (error) {
    logger.error('Contact message not sent', { err: error, ...(message ? { message } : {}) });

    return { success: false, error: NOT_SENT };
  }
};
