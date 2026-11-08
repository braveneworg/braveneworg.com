'use server';

import { randomBytes } from 'node:crypto';

import { headers } from 'next/headers';

import { clientIp } from '@/lib/client-ip';
import { AuditRequestsRepository } from '@/lib/repositories/AuditRequestsRepository';
import { getPayloadClient } from '@/lib/repositories/payload-client';
import { auditPayPath } from '@/lib/routes';
import { absoluteUrl } from '@/lib/seo/metadata';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { EmailService } from '@/lib/services/EmailService';
import { RateLimiter } from '@/lib/services/RateLimiter';
import { TurnstileService } from '@/lib/services/TurnstileService';
import { PAY_TOKEN_BYTES } from '@/lib/validation/audit-payment';
import {
  AUDIT_HONEYPOT_FIELD,
  type AuditField,
  type AuditFormState,
  type AuditRequest,
  auditRequestSchema,
} from '@/lib/validation/audit-request';

const NO_JS_NOTE = 'captcha: not verified (no-JS submit)';
const GENERIC_ERROR = 'Something went wrong. Please try again, or call us.';
const FIELDS: ReadonlySet<string> = new Set<AuditField>([
  'businessName',
  'websiteUrl',
  'contactName',
  'email',
  'phone',
  'message',
]);

/** Logs through Payload's logger, the one sink here; if Payload itself is down, nothing can log. */
const logError = async (details: object, message: string): Promise<void> => {
  try {
    (await getPayloadClient()).logger.error(details, message);
  } catch {
    // Payload is unavailable; the visitor still gets the generic error.
  }
};

type Parsed = { kind: 'bot' } | { kind: 'invalid'; state: AuditFormState } | { kind: 'valid'; request: AuditRequest };

const parse = (formData: FormData): Parsed => {
  const result = auditRequestSchema.safeParse(Object.fromEntries(formData));

  if (result.success) {
    return { kind: 'valid', request: result.data };
  }

  if (result.error.issues.some(({ path }) => path[0] === AUDIT_HONEYPOT_FIELD)) {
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

/** Rate limit, then captcha. `null` means the request may go ahead. */
const checkAbuse = async (request: AuditRequest, ip: string): Promise<AuditFormState | null> => {
  if (!RateLimiter.check(ip).allowed) {
    return {
      success: false,
      error: 'Too many requests from your connection. Please try again in a few minutes, or call us.',
    };
  }

  if (request.turnstileToken && !(await TurnstileService.verify(request.turnstileToken, ip))) {
    return { success: false, error: 'We could not confirm the request came from a person. Please try again.' };
  }

  return null;
};

/** The key to the request's pay page: random, so no id ever leaks through it. */
const issuePayToken = (): string => randomBytes(PAY_TOKEN_BYTES).toString('hex');

const store = (request: AuditRequest, payToken: string): ReturnType<typeof AuditRequestsRepository.create> => {
  const { businessName, websiteUrl, contactName, email, phone, message, turnstileToken } = request;
  const { utm_source, utm_medium, utm_campaign, utm_term, utm_content, referrer } = request;

  return AuditRequestsRepository.create({
    businessName,
    websiteUrl,
    contactName,
    email,
    phone,
    message,
    source: { utm_source, utm_medium, utm_campaign, utm_term, utm_content, referrer },
    payment: { payToken },
    status: 'new',
    // No token means the widget never ran: JavaScript was off. The owner
    // decided to keep these requests, flagged.
    internalNote: turnstileToken ? undefined : NO_JS_NOTE,
  });
};

/**
 * The audit form's action. Order: validate, honeypot, rate limit, Turnstile,
 * price, store, email (the requester only when Turnstile verified). A stored
 * request is a success even if an email fails: the owner sees it in the
 * admin, and the visitor is never asked to send it twice. The price is read
 * before storing, so a Website Audit service with no price fails the whole
 * request rather than storing a lead whose emails cannot name the fee.
 */
export const submitAuditRequest = async (_previous: AuditFormState, formData: FormData): Promise<AuditFormState> => {
  try {
    const parsed = parse(formData);

    if (parsed.kind === 'bot') {
      // Told it worked, so a bot has nothing to learn.
      return { success: true };
    }

    if (parsed.kind === 'invalid') {
      return parsed.state;
    }

    const refusal = await checkAbuse(parsed.request, clientIp(await headers()));

    if (refusal) {
      return refusal;
    }

    // A present token has been verified by now (`checkAbuse` refuses a failed
    // one). Without one, anyone could have typed the address, so only the
    // owner is told; emailing it would let a script send branded mail to
    // strangers from the business's own domain.
    const captchaVerified = Boolean(parsed.request.turnstileToken);
    const amount = await AuditPaymentService.price();
    const payToken = issuePayToken();
    const stored = await store(parsed.request, payToken);
    const payUrl = absoluteUrl(auditPayPath(payToken));
    const sends = await Promise.allSettled([
      EmailService.sendOwnerNotification(stored, { captchaVerified, amount }),
      ...(captchaVerified ? [EmailService.sendRequesterConfirmation(stored, { payUrl, amount })] : []),
    ]);
    const failures = sends.filter((send) => send.status === 'rejected');

    if (failures.length > 0) {
      await logError(
        { auditRequestId: stored.id, errors: failures.map(({ reason }) => String(reason)) },
        'Audit request stored, but an email failed'
      );
    }

    return { success: true, payToken };
  } catch (error) {
    await logError({ err: error }, 'Audit request failed');

    return { success: false, error: GENERIC_ERROR };
  }
};
