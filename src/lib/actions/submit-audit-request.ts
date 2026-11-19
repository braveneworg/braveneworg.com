'use server';

import { randomBytes } from 'node:crypto';

import { logLeadError, receiveSubmission } from '@/lib/lead-gate';
import { AuditRequestsRepository } from '@/lib/repositories/AuditRequestsRepository';
import { AuditCapacityService } from '@/lib/services/AuditCapacityService';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { EmailService } from '@/lib/services/EmailService';
import { PromoCodeService, type PromoQuote } from '@/lib/services/PromoCodeService';
import { PAY_TOKEN_BYTES } from '@/lib/validation/audit-payment';
import {
  AUDIT_FIELDS,
  type AuditFormState,
  type AuditRequest,
  auditRequestSchema,
} from '@/lib/validation/audit-request';
import { NOT_A_PROMO_CODE } from '@/lib/validation/promo-code';

const NO_JS_NOTE = 'captcha: not verified (no-JS submit)';
const GENERIC_ERROR = 'Something went wrong. Please try again, or call us.';
const CHECK_FIELDS = 'Check the highlighted fields.';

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

interface StoreOptions {
  verified: boolean;
  payToken: string;
  /** The Redemption: fixed here, and what the code's standing counts. */
  promo?: PromoQuote;
}

const store = (
  request: AuditRequest,
  { verified, payToken, promo }: StoreOptions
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
    promo,
    status: 'new',
    internalNote: verified ? undefined : NO_JS_NOTE,
  });
};

/** The field error for a code the form accepted that the service refuses now: unknown, or switched off since Apply. */
const DEAD_CODE: AuditFormState = { success: false, error: CHECK_FIELDS, fieldErrors: { promoCode: NOT_A_PROMO_CODE } };

/** The quote for the request's code: `undefined` without a code, `null` for one the service refuses. */
const quoteFor = (request: AuditRequest, price: number): Promise<PromoQuote | null | undefined> =>
  request.promoCode ? PromoCodeService.quote(request.promoCode, price) : Promise.resolve(undefined);

/**
 * The audit form's action. The lead gate parses, checks the honeypot, the
 * rate limit and Turnstile; what is left is capacity, price, promo code,
 * store, and one email, to the owner. While audits are full nothing is
 * stored and no code is redeemed: the answer carries the owner's wording and
 * the form offers the waitlist. That is asked fresh, after the gate, so a
 * page rendered while a slot was free cannot store a request, and a bot the
 * gate answers learns nothing about capacity. The requester is sent nothing here: paying
 * happens in the browser, in the same visit, and their first email is the
 * paid confirmation. A stored request is a success even if the email fails:
 * the owner sees it in the admin, and the visitor is never asked to send it
 * twice. The price is read before storing, so an audit price that cannot be
 * charged fails the whole request rather than storing a lead whose email
 * cannot name the fee. A code the service will not quote (switched off since
 * Apply) is a field error, never a silent full price.
 */
export const submitAuditRequest = async (_previous: AuditFormState, formData: FormData): Promise<AuditFormState> => {
  try {
    const outcome = await receiveSubmission(formData, GATE);

    if (outcome.kind === 'answered') {
      return outcome.state;
    }

    const { data: request, verified } = outcome;
    const full = await AuditCapacityService.fullNow();

    if (full) {
      return { success: false, full, error: full.message };
    }

    const price = await AuditPaymentService.price();
    const promo = await quoteFor(request, price);

    if (promo === null) {
      return DEAD_CODE;
    }

    const amount = promo?.amount ?? price;
    const payToken = issuePayToken();
    const stored = await store(request, { verified, payToken, promo });
    const named = promo ? { code: promo.code, percent: promo.percent } : undefined;

    try {
      await EmailService.sendOwnerNotification(stored, { captchaVerified: verified, amount, promo: named });
    } catch (error) {
      await logLeadError({ auditRequestId: stored.id, err: error }, 'Audit request stored, but the owner was not told');
    }

    return { success: true, payToken, amount };
  } catch (error) {
    await logLeadError({ err: error }, 'Audit request failed');

    return { success: false, error: GENERIC_ERROR };
  }
};
