import { z } from 'zod';

import { emailField, type FormState, leadFormFields, optionalText, requiredText } from './form-fields';

const MESSAGE_MAX = 2000;

/** One schema for the browser-side check and the server action. */
export const contactMessageSchema = z.object({
  name: requiredText('Enter your name.', 200),
  email: emailField,
  phone: optionalText(40),
  message: requiredText('Tell us why you are writing.', MESSAGE_MAX),
  ...leadFormFields,
});

export type ContactMessageInput = z.input<typeof contactMessageSchema>;
export type ContactMessageSubmission = z.output<typeof contactMessageSchema>;

/** The fields the form shows, so only their errors are returned to it. */
export const CONTACT_FIELDS = ['name', 'email', 'phone', 'message'] as const;

export type ContactField = (typeof CONTACT_FIELDS)[number];

/** A contact message as the owner receives it: who wrote, how to reach them, and why. */
export interface ContactMessage {
  name: string;
  email: string;
  phone?: string;
  message: string;
}

/** What the server action returns to the form. */
export type ContactFormState = FormState<ContactField>;

export const CONTACT_FORM_IDLE: ContactFormState = { success: false };
