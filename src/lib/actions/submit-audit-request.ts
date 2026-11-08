'use server';

import { randomBytes } from 'node:crypto';

import { logLeadError, receiveSubmission } from '@/lib/lead-gate';
import { AuditRequestsRepository } from '@/lib/repositories/AuditRequestsRepository';
import { auditPayPath } from '@/lib/routes';
import { absoluteUrl } from '@/lib/seo/metadata';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { EmailService } from '@/lib/services/EmailService';
import { PAY_TOKEN_BYTES } from '@/lib/validation/audit-payment';
import {
  AUDIT_FIELDS,
  type AuditFormState,
  type AuditRequest,
  auditRequestSchema,
} from '@/lib/validation/audit-request';

const NO_JS_NOTE = 'captcha: not verified (no-JS submit)';
const GENERIC_ERROR = 'Something went wrong. Please try again, or call us.';

/**
 * The owner decided to keep a request that arrived without a token (JavaScript
 * off), flagged, rather than lose the lead. The messages mention the phone
 * because the audit form shows no other way to reach the owner.
 */
const GATE = {
  schema: auditRequestSchema,
  fields: AUDIT_FIELDS,
  unverified: 'keep',
  messages: {
    tooMany: 'Too many requests from your connection. Please try again in a few minutes, or call us.',
    notAPerson: 'We could not confirm the request came from a person. Please try again.',
  },
} as const;

/** The key to the request's pay page: random, so no id ever leaks through it. */
const issuePayToken = (): string => randomBytes(PAY_TOKEN_BYTES).toString('hex');

const store = (
  request: AuditRequest,
  verified: boolean,
  payToken: string
): ReturnType<typeof AuditRequestsRepository.create> => {
  const { businessName, websiteUrl, contactName, email, phone, message } = request;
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
    internalNote: verified ? undefined : NO_JS_NOTE,
  });
};

/**
 * The audit form's action. The lead gate parses, checks the honeypot, the
 * rate limit and Turnstile; what is left is price, store, email (the
 * requester only when Verified). A stored request is a success even if an
 * email fails: the owner sees it in the admin, and the visitor is never asked
 * to send it twice. The price is read before storing, so a Website Audit
 * service with no price fails the whole request rather than storing a lead
 * whose emails cannot name the fee.
 */
export const submitAuditRequest = async (_previous: AuditFormState, formData: FormData): Promise<AuditFormState> => {
  try {
    const outcome = await receiveSubmission(formData, GATE);

    if (outcome.kind === 'answered') {
      return outcome.state;
    }

    // Without a verified token anyone could have typed the address, so only
    // the owner is told; emailing it would let a script send branded mail to
    // strangers from the business's own domain.
    const { data: request, verified } = outcome;
    const amount = await AuditPaymentService.price();
    const payToken = issuePayToken();
    const stored = await store(request, verified, payToken);
    const payUrl = absoluteUrl(auditPayPath(payToken));
    const sends = await Promise.allSettled([
      EmailService.sendOwnerNotification(stored, { captchaVerified: verified, amount }),
      ...(verified ? [EmailService.sendRequesterConfirmation(stored, { payUrl, amount })] : []),
    ]);
    const failures = sends.filter((send) => send.status === 'rejected');

    if (failures.length > 0) {
      await logLeadError(
        { auditRequestId: stored.id, errors: failures.map(({ reason }) => String(reason)) },
        'Audit request stored, but an email failed'
      );
    }

    return { success: true, payToken };
  } catch (error) {
    await logLeadError({ err: error }, 'Audit request failed');

    return { success: false, error: GENERIC_ERROR };
  }
};
