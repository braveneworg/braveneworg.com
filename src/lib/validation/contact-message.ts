import { z } from 'zod';

// This schema also runs in the browser; see `audit-request.ts` for why Zod
// must parse without eval under the nonce CSP.
z.config({ jitless: true });

/** The honeypot, as on the audit form: hidden from people, filled only by bots. */
export const CONTACT_HONEYPOT_FIELD = 'fax_number';

const MESSAGE_MAX = 2000;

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
export const contactMessageSchema = z.object({
  name: requiredText('Enter your name.', 200),
  email: z
    .string()
    .trim()
    .pipe(z.email({ error: 'Enter an email address, like you@example.com.' })),
  phone: optionalText(40),
  message: requiredText('Tell us why you are writing.', MESSAGE_MAX),
  [CONTACT_HONEYPOT_FIELD]: z.string().max(0).optional(),
  turnstileToken: optionalText(4096),
});

export type ContactMessageInput = z.input<typeof contactMessageSchema>;
export type ContactMessageSubmission = z.output<typeof contactMessageSchema>;

export type ContactField = 'name' | 'email' | 'phone' | 'message';

/** A contact message as the owner receives it: who wrote, how to reach them, and why. */
export interface ContactMessage {
  name: string;
  email: string;
  phone?: string;
  message: string;
}

/** What the server action returns to the form. */
export interface ContactFormState {
  success: boolean;
  error?: string;
  fieldErrors?: Partial<Record<ContactField, string>>;
}

export const CONTACT_FORM_IDLE: ContactFormState = { success: false };
