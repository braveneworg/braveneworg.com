/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { receiveSubmission } from '@/lib/lead-gate';
import { logger } from '@/lib/logger';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { WaitlistEntriesRepository } from '@/lib/repositories/WaitlistEntriesRepository';
import { EmailService } from '@/lib/services/EmailService';
import { FORM_IDLE } from '@/lib/validation/form-fields';
import type { WaitlistSubmission } from '@/lib/validation/waitlist-entry';

import { joinWaitlist } from './join-waitlist';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('@/lib/lead-gate', () => ({ receiveSubmission: vi.fn() }));
vi.mock('@/lib/repositories/GlobalsRepository', () => ({ GlobalsRepository: { siteSettings: vi.fn() } }));
vi.mock('@/lib/repositories/WaitlistEntriesRepository', () => ({
  WaitlistEntriesRepository: { upsertWaiting: vi.fn() },
}));
vi.mock('@/lib/services/EmailService', () => ({ EmailService: { sendWaitlistEntry: vi.fn() } }));

const SUBMISSION: WaitlistSubmission = {
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  turnstileToken: 'token-from-widget',
};
const ENTRY = {
  id: 'w1',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  status: 'waiting' as const,
  updatedAt: '',
  createdAt: '',
};

const submit = (): ReturnType<typeof joinWaitlist> => joinWaitlist(FORM_IDLE, new FormData());

describe('joinWaitlist', () => {
  beforeEach(() => {
    vi.mocked(GlobalsRepository.siteSettings).mockResolvedValue({ phone: '(919) 555-0142' } as Awaited<
      ReturnType<typeof GlobalsRepository.siteSettings>
    >);
    vi.mocked(receiveSubmission).mockResolvedValue({ kind: 'accepted', data: SUBMISSION, verified: true });
    vi.mocked(WaitlistEntriesRepository.upsertWaiting).mockResolvedValue({ entry: ENTRY, repeat: false });
    vi.mocked(EmailService.sendWaitlistEntry).mockResolvedValue(undefined);
  });

  describe('gate', () => {
    // Chosen default: like the contact and request-a-code forms, an entry
    // without a Turnstile token is refused, so a script cannot fill the
    // owner's list. With JavaScript off the form cannot pass, so its message
    // gives the phone number: the one way left to reach the owner.
    it('refuses unverified entries, names the fields the form shows, and gives the phone number', async () => {
      await submit();

      expect(vi.mocked(receiveSubmission).mock.calls[0]?.[1]).toMatchObject({
        unverified: 'refuse',
        fields: ['email', 'phone'],
        messages: {
          tooMany: 'Too many requests from your connection. Please try again in a few minutes.',
          notAPerson:
            'We could not confirm this came from a person. Turn on JavaScript and try again, or call us at (919) 555-0142.',
        },
      });
    });

    it('returns the gate’s answer as is, storing and emailing nothing', async () => {
      const state = { success: false, error: 'Too many requests from your connection.' };
      vi.mocked(receiveSubmission).mockResolvedValue({ kind: 'answered', state });

      expect({
        result: await submit(),
        stored: vi.mocked(WaitlistEntriesRepository.upsertWaiting).mock.calls.length,
        sent: vi.mocked(EmailService.sendWaitlistEntry).mock.calls.length,
      }).toEqual({ result: state, stored: 0, sent: 0 });
    });
  });

  describe('success', () => {
    it('stores the email and the phone, and nothing else the form carried', async () => {
      await submit();

      expect(WaitlistEntriesRepository.upsertWaiting).toHaveBeenCalledWith({
        email: 'pat@example.com',
        phone: '(919) 555-0100',
      });
    });

    // Decision: the entry is kept in the admin and emailed to the audit form's notification address.
    it('tells the owner about the stored entry', async () => {
      await submit();

      expect(EmailService.sendWaitlistEntry).toHaveBeenCalledWith(ENTRY, { repeat: false });
    });

    it('tells the owner when the address was already waiting', async () => {
      vi.mocked(WaitlistEntriesRepository.upsertWaiting).mockResolvedValue({ entry: ENTRY, repeat: true });

      await submit();

      expect(EmailService.sendWaitlistEntry).toHaveBeenCalledWith(ENTRY, { repeat: true });
    });

    it('reports success', async () => {
      expect(await submit()).toEqual({ success: true });
    });

    // Decision: the record is the truth. A failed email is logged and the visitor still succeeds.
    it('still succeeds when the owner’s email fails, and logs it against the entry', async () => {
      vi.mocked(EmailService.sendWaitlistEntry).mockRejectedValue(new Error('Resend: down'));

      expect({ result: await submit(), logged: vi.mocked(logger.error).mock.calls[0] }).toEqual({
        result: { success: true },
        logged: [
          'Waitlist entry stored, but the owner was not told',
          { err: expect.any(Error), waitlistEntryId: 'w1' },
        ],
      });
    });
  });

  describe('failure', () => {
    it('says the entry was not stored when the database refuses it, emailing nothing, and logs why', async () => {
      vi.mocked(WaitlistEntriesRepository.upsertWaiting).mockRejectedValue(new Error('database unavailable'));

      expect({
        result: await submit(),
        sent: vi.mocked(EmailService.sendWaitlistEntry).mock.calls.length,
        logged: vi.mocked(logger.error).mock.calls[0],
      }).toEqual({
        result: {
          success: false,
          error: 'Something went wrong and you were not added to the waitlist. Please try again, or call us.',
        },
        sent: 0,
        logged: ['Waitlist entry not stored', { err: expect.any(Error) }],
      });
    });

    it('answers the same way when the gate itself fails', async () => {
      vi.mocked(receiveSubmission).mockRejectedValue(new Error('headers unavailable'));

      expect(await submit()).toEqual({
        success: false,
        error: 'Something went wrong and you were not added to the waitlist. Please try again, or call us.',
      });
    });
  });
});
