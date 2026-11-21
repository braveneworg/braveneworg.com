'use client';

import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PhoneLink } from '@/components/ui/phone-link';
import { Textarea } from '@/components/ui/textarea';
import { sendContactMessage } from '@/lib/actions/send-contact-message';
import { contactMessageSchema } from '@/lib/validation/contact-message';

import { LeadForm, LeadFormThanks } from './lead-form';

interface ContactFormProps {
  turnstileSiteKey: string;
  nonce?: string;
  /** The public email, offered as the way around a failed send. */
  email: string;
  /** The phone number as displayed, offered the same way. */
  phone: string;
}

const ALERT_LINK = 'underline underline-offset-4 hover:decoration-current';

/**
 * The contact form, built on `LeadForm`. The email is the only delivery, so
 * every form-level error ends with the other ways to reach the owner.
 */
export const ContactForm = ({ turnstileSiteKey, nonce, email, phone }: ContactFormProps) => (
  <LeadForm
    label="Contact"
    schema={contactMessageSchema}
    action={sendContactMessage}
    turnstileSiteKey={turnstileSiteKey}
    nonce={nonce}
    className="max-w-xl gap-6"
    submit={{ label: 'Send message', size: 'lg' }}
    errorHelp={
      <>
        You can also email{' '}
        <a href={`mailto:${email}`} className={ALERT_LINK}>
          {email}
        </a>{' '}
        or call <PhoneLink phone={phone} className={ALERT_LINK} />.
      </>
    }
    thanks={() => <LeadFormThanks className="p-6">Thanks. We&apos;ll reply by email.</LeadFormThanks>}
  >
    {({ register, errors }) => (
      <>
        <Field label="Your name" error={errors.get('name')}>
          {(control) => <Input {...control} {...register('name')} autoComplete="name" required />}
        </Field>
        <Field label="Email" error={errors.get('email')}>
          {(control) => <Input {...control} {...register('email')} type="email" autoComplete="email" required />}
        </Field>
        <Field label="Phone" optional error={errors.get('phone')}>
          {(control) => <Input {...control} {...register('phone')} type="tel" autoComplete="tel" />}
        </Field>
        <Field label="How can we help?" error={errors.get('message')}>
          {(control) => <Textarea {...control} {...register('message')} required />}
        </Field>
      </>
    )}
  </LeadForm>
);
