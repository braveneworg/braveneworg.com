import { z } from 'zod';

// This schema also runs in the browser. Zod 4 probes `new Function('')` to
// decide whether to compile parsers, and the site's nonce CSP refuses eval, so
// every page that loads the schema logged a CSP violation (and Lighthouse
// marked best-practices down). Jitless parsing never probes.
z.config({ jitless: true });

/**
 * The honeypot: a field hidden from people and assistive technology that only
 * a bot fills in. Named so browser autofill leaves it alone.
 */
export const AUDIT_HONEYPOT_FIELD = 'fax_number';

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

const requiredText = (message: string, max: number): z.ZodString =>
  z.string().trim().min(1, message).max(max, `Keep this under ${max} characters.`);

const optionalText = (max: number): z.ZodType<string | undefined, string | undefined> =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters.`)
    .optional()
    .transform((value) => value || undefined);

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
  email: z
    .string()
    .trim()
    .pipe(z.email({ error: 'Enter an email address, like you@example.com.' })),
  phone: optionalText(40),
  message: optionalText(2000),
  [AUDIT_HONEYPOT_FIELD]: z.string().max(0).optional(),
  turnstileToken: optionalText(4096),
  utm_source: optionalText(200),
  utm_medium: optionalText(200),
  utm_campaign: optionalText(200),
  utm_term: optionalText(200),
  utm_content: optionalText(200),
  referrer: optionalText(500),
});

export type AuditRequestInput = z.input<typeof auditRequestSchema>;
export type AuditRequest = z.output<typeof auditRequestSchema>;

export type AuditField = 'businessName' | 'websiteUrl' | 'contactName' | 'email' | 'phone' | 'message';

/** What the server action returns to the form. */
export interface AuditFormState {
  success: boolean;
  error?: string;
  fieldErrors?: Partial<Record<AuditField, string>>;
  /** On success: the key to the stored request's payment, for the pay button. */
  payToken?: string;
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
