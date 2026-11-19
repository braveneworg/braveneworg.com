import { z } from 'zod';

import type { FullNotice } from '@/lib/audit-capacity';

import { emailField, type FormState, leadFormFields, optionalText, requiredText } from './form-fields';
import { promoCodeField } from './promo-code';

const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const PLAIN_HTTP = /^http:/i;

/**
 * `"ncpsweb.com"` → `"https://ncpsweb.com"`. Adds a missing scheme, upgrades
 * `http:`, and refuses anything that is not a public web address.
 */
const toHttpsUrl = (value: string): string | null => {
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

/** One schema for the browser-side check and the server action. */
export const auditRequestSchema = z.object({
  businessName: requiredText('Enter your business name.', 200),
  websiteUrl: z
    .string()
    .trim()
    .transform((value, context) => {
      const url = toHttpsUrl(value);

      if (url === null) {
        context.addIssue({ code: 'custom', message: 'Enter your website address.' });
        return z.NEVER;
      }

      return url;
    }),
  contactName: requiredText('Enter your name.', 200),
  email: emailField,
  phone: optionalText(40),
  message: optionalText(2000),
  promoCode: promoCodeField,
  ...leadFormFields,
  utm_source: optionalText(200),
  utm_medium: optionalText(200),
  utm_campaign: optionalText(200),
  utm_term: optionalText(200),
  utm_content: optionalText(200),
  referrer: optionalText(500),
});

export type AuditRequestInput = z.input<typeof auditRequestSchema>;
export type AuditRequest = z.output<typeof auditRequestSchema>;

/** The fields the form shows, so only their errors are returned to it. */
export const AUDIT_FIELDS = [
  'businessName',
  'websiteUrl',
  'contactName',
  'email',
  'phone',
  'message',
  'promoCode',
] as const;

export type AuditField = (typeof AUDIT_FIELDS)[number];

/** What the server action returns to the form. */
export interface AuditFormState extends FormState<AuditField> {
  /** On success: the key to the stored request's payment, for the pay button. */
  payToken?: string;
  /** On success: the price the request was stored with, in US dollars, discount included. */
  amount?: number;
  /** On a refusal because audits are full: the owner's wording, for the waitlist dialog. Nothing was stored. */
  full?: FullNotice;
}

export const AUDIT_FORM_IDLE: AuditFormState = { success: false };

/** UTM parameters and referrer, as the audit page passes them to the form. */
export type AuditSource = Partial<
  Record<'utm_source' | 'utm_medium' | 'utm_campaign' | 'utm_term' | 'utm_content' | 'referrer', string>
>;

/** The fields of a stored request that the two audit emails show. */
export interface AuditEmailRequest {
  businessName: string;
  websiteUrl: string;
  contactName: string;
  email: string;
  phone?: string | null;
  message?: string | null;
}
