'use server';

import { type LeadGateOptions, logLeadError, receiveSubmission } from '@/lib/lead-gate';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { WaitlistEntriesRepository } from '@/lib/repositories/WaitlistEntriesRepository';
import { EmailService } from '@/lib/services/EmailService';
import {
  WAITLIST_FIELDS,
  waitlistEntrySchema,
  type WaitlistField,
  type WaitlistFormState,
  type WaitlistSubmission,
} from '@/lib/validation/waitlist-entry';

const NOT_STORED = 'Something went wrong and you were not added to the waitlist. Please try again, or call us.';

/**
 * Refused without a token, like a contact message and a code request: a
 * script must not be able to fill the owner's list. A browser with
 * JavaScript off can never pass, so that message gives the phone number, the
 * one way left to reach the owner.
 */
const gateFor = (phone: string): LeadGateOptions<WaitlistField, WaitlistSubmission> => ({
  schema: waitlistEntrySchema,
  fields: WAITLIST_FIELDS,
  unverified: 'refuse',
  messages: {
    tooMany: 'Too many requests from your connection. Please try again in a few minutes.',
    notAPerson: `We could not confirm this came from a person. Turn on JavaScript and try again, or call us at ${phone}.`,
  },
});

/**
 * The waitlist form's action. The lead gate parses, checks the honeypot, the
 * rate limit and Turnstile; what is left is the entry and one email, to the
 * owner. The stored entry is the truth: if the email fails it is logged and
 * the visitor still succeeds, because the owner sees the entry in the admin.
 * The visitor is sent nothing. Whether audits are still full is not asked: a
 * page loaded while they were may offer the form after a slot opens, and
 * that entry is kept all the same.
 */
export const joinWaitlist = async (_previous: WaitlistFormState, formData: FormData): Promise<WaitlistFormState> => {
  try {
    const { phone: ownerPhone } = await GlobalsRepository.siteSettings();
    const outcome = await receiveSubmission(formData, gateFor(ownerPhone));

    if (outcome.kind === 'answered') {
      return outcome.state;
    }

    const { email, phone } = outcome.data;
    const { entry, repeat } = await WaitlistEntriesRepository.upsertWaiting({ email, phone });

    try {
      await EmailService.sendWaitlistEntry(entry, { repeat });
    } catch (error) {
      await logLeadError(
        { err: error, waitlistEntryId: entry.id },
        'Waitlist entry stored, but the owner was not told'
      );
    }

    return { success: true };
  } catch (error) {
    await logLeadError({ err: error }, 'Waitlist entry not stored');

    return { success: false, error: NOT_STORED };
  }
};
