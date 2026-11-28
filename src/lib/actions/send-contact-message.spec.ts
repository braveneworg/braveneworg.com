/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { receiveSubmission } from '@/lib/lead-gate';
import { logger } from '@/lib/logger';
import { EmailService } from '@/lib/services/EmailService';
import type { ContactMessageSubmission } from '@/lib/validation/contact-message';
import { FORM_IDLE } from '@/lib/validation/form-fields';

import { sendContactMessage } from './send-contact-message';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('@/lib/lead-gate', () => ({ receiveSubmission: vi.fn() }));
vi.mock('@/lib/services/EmailService', () => ({ EmailService: { sendContactMessage: vi.fn() } }));

const SUBMISSION: ContactMessageSubmission = {
  name: 'Pat Owner',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  message: 'Can you take on a site rebuild this winter?',
  turnstileToken: 'token-from-widget',
};

const MESSAGE = {
  name: 'Pat Owner',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  message: 'Can you take on a site rebuild this winter?',
};

const submit = (): ReturnType<typeof sendContactMessage> => sendContactMessage(FORM_IDLE, new FormData());

describe('sendContactMessage', () => {
  beforeEach(() => {
    vi.mocked(receiveSubmission).mockResolvedValue({ kind: 'accepted', data: SUBMISSION, verified: true });
    vi.mocked(EmailService.sendContactMessage).mockResolvedValue(undefined);
  });

  describe('gate', () => {
    // Nothing is stored for the owner to judge later, so an unverified message
    // is refused rather than kept flagged as an audit request would be.
    it('refuses unverified messages and names the fields the form shows', async () => {
      await submit();

      expect(vi.mocked(receiveSubmission).mock.calls[0]?.[1]).toMatchObject({
        unverified: 'refuse',
        fields: ['name', 'email', 'phone', 'message'],
        messages: {
          tooMany: 'Too many messages from your connection. Please try again in a few minutes.',
          notAPerson: 'We could not confirm the message came from a person. Turn on JavaScript and try again.',
        },
      });
    });

    it('returns the gate’s answer as is, sending nothing', async () => {
      const state = { success: false, error: 'Too many messages from your connection.' };
      vi.mocked(receiveSubmission).mockResolvedValue({ kind: 'answered', state });

      expect({ result: await submit(), sent: vi.mocked(EmailService.sendContactMessage).mock.calls.length }).toEqual({
        result: state,
        sent: 0,
      });
    });
  });

  describe('success', () => {
    it('emails the owner the message, without the token', async () => {
      await submit();

      expect(vi.mocked(EmailService.sendContactMessage).mock.calls[0]?.[0]).toEqual(MESSAGE);
    });

    it('leaves an empty phone out of the message', async () => {
      const withoutPhone: ContactMessageSubmission = { ...SUBMISSION, phone: undefined };
      vi.mocked(receiveSubmission).mockResolvedValue({ kind: 'accepted', data: withoutPhone, verified: true });

      await submit();

      expect(vi.mocked(EmailService.sendContactMessage).mock.calls[0]?.[0]).not.toHaveProperty('phone');
    });

    it('reports success', async () => {
      expect(await submit()).toEqual({ success: true });
    });
  });

  describe('failure before there is a message', () => {
    it('logs the cause alone and tells the visitor the message was not sent', async () => {
      vi.mocked(receiveSubmission).mockRejectedValue(new Error('headers unavailable'));

      expect({ result: await submit(), logged: vi.mocked(logger.error).mock.calls[0] }).toEqual({
        result: { success: false, error: 'Something went wrong and your message was not sent.' },
        logged: ['Contact message not sent', { err: expect.any(Error) }],
      });
    });
  });

  // The email is the only delivery. When it fails the visitor is told so, and
  // the message goes to the log so the lead is not lost outright.
  describe('email failure', () => {
    beforeEach(() => {
      vi.mocked(EmailService.sendContactMessage).mockRejectedValue(new Error('Resend: domain not verified'));
    });

    it('tells the visitor the message was not sent', async () => {
      expect(await submit()).toEqual({
        success: false,
        error: 'Something went wrong and your message was not sent.',
      });
    });

    it('logs the message itself', async () => {
      await submit();

      expect(logger.error).toHaveBeenCalledWith('Contact message not sent', {
        err: expect.any(Error),
        message: MESSAGE,
      });
    });
  });
});
