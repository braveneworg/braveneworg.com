'use server';

import { headers } from 'next/headers';

import { clientIp } from '@/lib/client-ip';
import { getPayloadClient } from '@/lib/repositories/payload-client';
import { EmailService } from '@/lib/services/EmailService';
import { RateLimiter } from '@/lib/services/RateLimiter';
import { TurnstileService } from '@/lib/services/TurnstileService';
import {
  CONTACT_HONEYPOT_FIELD,
  type ContactField,
  type ContactFormState,
  type ContactMessage,
  contactMessageSchema,
  type ContactMessageSubmission,
} from '@/lib/validation/contact-message';

const NOT_SENT = 'Something went wrong and your message was not sent.';
const NOT_A_PERSON = 'We could not confirm the message came from a person. Turn on JavaScript and try again.';
const TOO_MANY = 'Too many messages from your connection. Please try again in a few minutes.';
const FIELDS: ReadonlySet<string> = new Set<ContactField>(['name', 'email', 'phone', 'message']);

/** Logs through Payload's logger, the one sink here; if Payload itself is down, nothing can log. */
const logError = async (details: object, message: string): Promise<void> => {
  try {
    (await getPayloadClient()).logger.error(details, message);
  } catch {
    // Payload is unavailable; the visitor still gets the honest error.
  }
};

type Parsed =
  | { kind: 'bot' }
  | { kind: 'invalid'; state: ContactFormState }
  | { kind: 'valid'; submission: ContactMessageSubmission };

const parse = (formData: FormData): Parsed => {
  const result = contactMessageSchema.safeParse(Object.fromEntries(formData));

  if (result.success) {
    return { kind: 'valid', submission: result.data };
  }

  if (result.error.issues.some(({ path }) => path[0] === CONTACT_HONEYPOT_FIELD)) {
    return { kind: 'bot' };
  }

  // The first message per field, for the fields the form shows.
  const fieldErrors = Object.fromEntries(
    result.error.issues
      .map(({ path, message }) => [String(path[0]), message] as const)
      .filter(([field]) => FIELDS.has(field))
      .reverse()
  );

  return { kind: 'invalid', state: { success: false, error: 'Check the highlighted fields.', fieldErrors } };
};

/**
 * Rate limit, then captcha. `null` means the message may go ahead. Unlike an
 * audit request, a message without a token is refused: nothing is stored for
 * the owner to judge later, so an unverified message would reach the inbox
 * with no gate but the honeypot.
 */
const checkAbuse = async (submission: ContactMessageSubmission, ip: string): Promise<ContactFormState | null> => {
  if (!RateLimiter.check(ip).allowed) {
    return { success: false, error: TOO_MANY };
  }

  if (!submission.turnstileToken || !(await TurnstileService.verify(submission.turnstileToken, ip))) {
    return { success: false, error: NOT_A_PERSON };
  }

  return null;
};

const toMessage = ({ name, email, phone, message }: ContactMessageSubmission): ContactMessage => ({
  name,
  email,
  ...(phone ? { phone } : {}),
  message,
});

/**
 * The contact form's action. Order: validate, honeypot, rate limit, Turnstile,
 * email. The email is the only delivery, so a failed send is reported to the
 * visitor as such, and the message is logged so the lead can be recovered.
 */
export const sendContactMessage = async (
  _previous: ContactFormState,
  formData: FormData
): Promise<ContactFormState> => {
  let message: ContactMessage | undefined;

  try {
    const parsed = parse(formData);

    if (parsed.kind === 'bot') {
      // Told it worked, so a bot has nothing to learn.
      return { success: true };
    }

    if (parsed.kind === 'invalid') {
      return parsed.state;
    }

    const refusal = await checkAbuse(parsed.submission, clientIp(await headers()));

    if (refusal) {
      return refusal;
    }

    message = toMessage(parsed.submission);
    await EmailService.sendContactMessage(message);

    return { success: true };
  } catch (error) {
    await logError({ err: error, ...(message ? { message } : {}) }, 'Contact message not sent');

    return { success: false, error: NOT_SENT };
  }
};
