/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { receiveSubmission } from '@/lib/lead-gate';
import { logger } from '@/lib/logger';
import { EmailService } from '@/lib/services/EmailService';
import { PromoCodeService } from '@/lib/services/PromoCodeService';
import { FORM_IDLE } from '@/lib/validation/form-fields';
import type { PromoCodeRequestSubmission } from '@/lib/validation/promo-code-request';

import { requestPromoCode } from './request-promo-code';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('@/lib/lead-gate', () => ({ receiveSubmission: vi.fn() }));
vi.mock('@/lib/services/EmailService', () => ({
  EmailService: { sendPromoCode: vi.fn(), sendPromoCodeRequested: vi.fn() },
}));
vi.mock('@/lib/services/PromoCodeService', () => ({ PromoCodeService: { offered: vi.fn() } }));

const OFFERED = { code: 'EAKWTMC', percent: 33, tiered: true };
const SUBMISSION: PromoCodeRequestSubmission = { email: 'pat@example.com', turnstileToken: 'token-from-widget' };

const submit = (): ReturnType<typeof requestPromoCode> => requestPromoCode(FORM_IDLE, new FormData());

describe('requestPromoCode', () => {
  beforeEach(() => {
    vi.mocked(receiveSubmission).mockResolvedValue({ kind: 'accepted', data: SUBMISSION, verified: true });
    vi.mocked(PromoCodeService.offered).mockResolvedValue(OFFERED);
    vi.mocked(EmailService.sendPromoCode).mockResolvedValue(undefined);
    vi.mocked(EmailService.sendPromoCodeRequested).mockResolvedValue(undefined);
  });

  describe('gate', () => {
    // Branded mail to any typed address is an abuse vector, so like a contact
    // message a request without a token is refused; nothing is stored.
    it('refuses unverified requests and names the one field the form shows', async () => {
      await submit();

      expect(vi.mocked(receiveSubmission).mock.calls[0]?.[1]).toMatchObject({
        unverified: 'refuse',
        fields: ['email'],
        messages: {
          tooMany: 'Too many requests from your connection. Please try again in a few minutes.',
          notAPerson: 'We could not confirm the request came from a person. Turn on JavaScript and try again.',
        },
      });
    });

    it('returns the gate’s answer as is, emailing nothing', async () => {
      const state = { success: false, error: 'Too many requests from your connection.' };
      vi.mocked(receiveSubmission).mockResolvedValue({ kind: 'answered', state });

      expect({ result: await submit(), sent: vi.mocked(EmailService.sendPromoCode).mock.calls.length }).toEqual({
        result: state,
        sent: 0,
      });
    });
  });

  describe('success', () => {
    it('emails the offered code to the visitor', async () => {
      await submit();

      expect(EmailService.sendPromoCode).toHaveBeenCalledWith('pat@example.com', OFFERED);
    });

    // Decision: the owner hears about every request, for follow-up if the
    // code goes unused, and the request is kept nowhere else.
    it('tells the owner who asked, and which code they were sent', async () => {
      await submit();

      expect(EmailService.sendPromoCodeRequested).toHaveBeenCalledWith('pat@example.com', OFFERED);
    });

    it('reports success', async () => {
      expect(await submit()).toEqual({ success: true });
    });

    it('still succeeds when only the owner’s email fails, and logs it', async () => {
      vi.mocked(EmailService.sendPromoCodeRequested).mockRejectedValue(new Error('Resend: down'));

      expect({ result: await submit(), logged: vi.mocked(logger.error).mock.calls[0] }).toEqual({
        result: { success: true },
        logged: ['Promo code sent, but the owner was not told', { err: expect.any(Error), email: 'pat@example.com' }],
      });
    });
  });

  describe('no code on offer', () => {
    it('says so honestly, emailing nothing, and logs it for the owner', async () => {
      vi.mocked(PromoCodeService.offered).mockResolvedValue(null);

      expect({
        result: await submit(),
        sent: vi.mocked(EmailService.sendPromoCode).mock.calls.length,
        logged: vi.mocked(logger.error).mock.calls[0]?.[0],
      }).toEqual({
        result: { success: false, error: 'No promo code is on offer right now. Please try again later.' },
        sent: 0,
        logged: 'Promo code requested, but no code is offered',
      });
    });
  });

  describe('failure', () => {
    it('logs a failure before an address is known without one', async () => {
      vi.mocked(receiveSubmission).mockRejectedValue(new Error('headers unavailable'));

      expect({ result: await submit(), logged: vi.mocked(logger.error).mock.calls[0] }).toEqual({
        result: { success: false, error: 'Something went wrong and your code was not sent.' },
        logged: ['Promo code not sent', { err: expect.any(Error) }],
      });
    });

    it('reports that the code was not sent when the visitor’s email fails, and logs the address', async () => {
      vi.mocked(EmailService.sendPromoCode).mockRejectedValue(new Error('Resend: down'));

      expect({ result: await submit(), logged: vi.mocked(logger.error).mock.calls[0] }).toEqual({
        result: { success: false, error: 'Something went wrong and your code was not sent.' },
        logged: ['Promo code not sent', { err: expect.any(Error), email: 'pat@example.com' }],
      });
    });
  });
});
