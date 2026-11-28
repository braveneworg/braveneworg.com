/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { receiveSubmission } from '@/lib/lead-gate';
import { logger } from '@/lib/logger';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { QuoteRequestsRepository } from '@/lib/repositories/QuoteRequestsRepository';
import { EmailService } from '@/lib/services/EmailService';
import { FORM_IDLE } from '@/lib/validation/form-fields';
import { quoteRequestSchema, type QuoteRequestSubmission } from '@/lib/validation/quote-request';

import { submitQuoteRequest } from './submit-quote-request';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('@/lib/lead-gate', () => ({ receiveSubmission: vi.fn() }));
vi.mock('@/lib/repositories/GlobalsRepository', () => ({ GlobalsRepository: { siteSettings: vi.fn() } }));
vi.mock('@/lib/repositories/QuoteRequestsRepository', () => ({ QuoteRequestsRepository: { create: vi.fn() } }));
vi.mock('@/lib/services/EmailService', () => ({ EmailService: { sendQuoteRequest: vi.fn() } }));

const SUBMISSION: QuoteRequestSubmission = {
  firstName: 'Pat',
  lastName: 'Owner',
  phone: '(919) 555-0100',
  email: 'pat@example.com',
  website: 'https://ncpsweb.com',
  message: 'A booking page for my salon, with online payments.',
  turnstileToken: 'token-from-widget',
  utm_source: 'google',
  utm_medium: undefined,
  utm_campaign: undefined,
  utm_term: undefined,
  utm_content: undefined,
  referrer: 'https://google.com/',
};
const STORED = {
  id: 'q1',
  firstName: 'Pat',
  lastName: 'Owner',
  fullName: 'Pat Owner',
  phone: '(919) 555-0100',
  email: 'pat@example.com',
  website: 'https://ncpsweb.com',
  message: 'A booking page for my salon, with online payments.',
  status: 'new' as const,
  updatedAt: '',
  createdAt: '',
};
const NOT_SENT = 'Something went wrong and your request was not sent.';

const submit = (): ReturnType<typeof submitQuoteRequest> => submitQuoteRequest(FORM_IDLE, new FormData());

describe('submitQuoteRequest', () => {
  beforeEach(() => {
    vi.mocked(GlobalsRepository.siteSettings).mockResolvedValue({ email: 'web@example.com' } as Awaited<
      ReturnType<typeof GlobalsRepository.siteSettings>
    >);
    vi.mocked(receiveSubmission).mockResolvedValue({ kind: 'accepted', data: SUBMISSION, verified: true });
    vi.mocked(QuoteRequestsRepository.create).mockResolvedValue(STORED);
    vi.mocked(EmailService.sendQuoteRequest).mockResolvedValue(undefined);
  });

  describe('gate', () => {
    // Decision: a request without a Turnstile token is refused. The form adds
    // the public email and the phone number after either message, so they
    // leave out "call us".
    it('refuses unverified requests, with the quote form’s schema, fields and messages', async () => {
      await submit();

      expect(vi.mocked(receiveSubmission).mock.calls[0]?.[1]).toEqual({
        schema: quoteRequestSchema,
        fields: ['firstName', 'lastName', 'phone', 'email', 'website', 'message'],
        unverified: 'refuse',
        messages: {
          tooMany: 'Too many requests from your connection. Please try again in a few minutes.',
          notAPerson: 'We could not confirm the request came from a person. Turn on JavaScript and try again.',
        },
      });
    });

    it('returns the gate’s answer as is, storing and emailing nothing', async () => {
      const state = { success: false, error: 'Check the highlighted fields.', fieldErrors: { email: 'Enter it.' } };
      vi.mocked(receiveSubmission).mockResolvedValue({ kind: 'answered', state });

      expect({
        result: await submit(),
        stored: vi.mocked(QuoteRequestsRepository.create).mock.calls.length,
        sent: vi.mocked(EmailService.sendQuoteRequest).mock.calls.length,
      }).toEqual({ result: state, stored: 0, sent: 0 });
    });
  });

  describe('success', () => {
    it('stores what the visitor sent and where they came from, as a new request', async () => {
      await submit();

      expect(QuoteRequestsRepository.create).toHaveBeenCalledWith({
        firstName: 'Pat',
        lastName: 'Owner',
        email: 'pat@example.com',
        phone: '(919) 555-0100',
        website: 'https://ncpsweb.com',
        message: 'A booking page for my salon, with online payments.',
        source: {
          utm_source: 'google',
          utm_medium: undefined,
          utm_campaign: undefined,
          utm_term: undefined,
          utm_content: undefined,
          referrer: 'https://google.com/',
        },
        status: 'new',
      });
    });

    // Decision: the request is delivered to the public email from Site settings. No variable names the address.
    it('emails the stored request to the public email', async () => {
      await submit();

      expect(EmailService.sendQuoteRequest).toHaveBeenCalledWith(STORED, { to: 'web@example.com' });
    });

    // Decision: stored first, then emailed, the waitlist's order.
    it('stores the request before it emails anyone', async () => {
      await submit();

      expect(vi.mocked(QuoteRequestsRepository.create).mock.invocationCallOrder[0]).toBeLessThan(
        vi.mocked(EmailService.sendQuoteRequest).mock.invocationCallOrder[0] ?? 0
      );
    });

    it('reports success', async () => {
      expect(await submit()).toEqual({ success: true });
    });

    // Decision: the record is the truth. A failed email is logged and the visitor still succeeds.
    it('still succeeds when the owner’s email fails, and logs it against the request', async () => {
      vi.mocked(EmailService.sendQuoteRequest).mockRejectedValue(new Error('Resend: down'));

      expect({ result: await submit(), logged: vi.mocked(logger.error).mock.calls[0] }).toEqual({
        result: { success: true },
        logged: ['Quote request stored, but the owner was not told', { err: expect.any(Error), quoteRequestId: 'q1' }],
      });
    });

    it('still succeeds when the public email cannot be read, and logs it the same way', async () => {
      vi.mocked(GlobalsRepository.siteSettings).mockRejectedValue(new Error('database unavailable'));

      expect({ result: await submit(), logged: vi.mocked(logger.error).mock.calls[0]?.[0] }).toEqual({
        result: { success: true },
        logged: 'Quote request stored, but the owner was not told',
      });
    });
  });

  describe('failure', () => {
    it('says the request was not sent when the database refuses it, emailing nothing, and logs why', async () => {
      vi.mocked(QuoteRequestsRepository.create).mockRejectedValue(new Error('database unavailable'));

      expect({
        result: await submit(),
        sent: vi.mocked(EmailService.sendQuoteRequest).mock.calls.length,
        logged: vi.mocked(logger.error).mock.calls[0],
      }).toEqual({
        result: { success: false, error: NOT_SENT },
        sent: 0,
        logged: ['Quote request not stored', { err: expect.any(Error) }],
      });
    });

    it('answers the same way when the gate itself fails', async () => {
      vi.mocked(receiveSubmission).mockRejectedValue(new Error('headers unavailable'));

      expect(await submit()).toEqual({ success: false, error: NOT_SENT });
    });
  });
});
