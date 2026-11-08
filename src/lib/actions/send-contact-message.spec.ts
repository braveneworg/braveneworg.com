import { headers } from 'next/headers';

import { getPayloadClient } from '@/lib/repositories/payload-client';
import { EmailService } from '@/lib/services/EmailService';
import { RateLimiter } from '@/lib/services/RateLimiter';
import { TurnstileService } from '@/lib/services/TurnstileService';
import { CONTACT_FORM_IDLE, CONTACT_HONEYPOT_FIELD } from '@/lib/validation/contact-message';

import { sendContactMessage } from './send-contact-message';

vi.mock('@/lib/repositories/payload-client', () => ({ getPayloadClient: vi.fn() }));
vi.mock('@/lib/services/EmailService', () => ({ EmailService: { sendContactMessage: vi.fn() } }));
vi.mock('@/lib/services/RateLimiter', () => ({ RateLimiter: { check: vi.fn() } }));
vi.mock('@/lib/services/TurnstileService', () => ({ TurnstileService: { verify: vi.fn() } }));

const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn() };

const FIELDS = {
  name: 'Pat Owner',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  message: 'Can you take on a site rebuild this winter?',
  [CONTACT_HONEYPOT_FIELD]: '',
  turnstileToken: 'token-from-widget',
};

const form = (overrides: Record<string, string> = {}): FormData => {
  const data = new FormData();
  Object.entries({ ...FIELDS, ...overrides }).forEach(([key, value]) => data.append(key, value));
  return data;
};

const submit = (overrides?: Record<string, string>): ReturnType<typeof sendContactMessage> =>
  sendContactMessage(CONTACT_FORM_IDLE, form(overrides));

describe('sendContactMessage', () => {
  beforeEach(() => {
    vi.mocked(headers).mockResolvedValue(new Headers({ 'x-forwarded-for': '203.0.113.7' }));
    vi.mocked(getPayloadClient).mockResolvedValue({ logger } as unknown as Awaited<
      ReturnType<typeof getPayloadClient>
    >);
    vi.mocked(RateLimiter.check).mockReturnValue({ allowed: true });
    vi.mocked(TurnstileService.verify).mockResolvedValue(true);
    vi.mocked(EmailService.sendContactMessage).mockResolvedValue(undefined);
  });

  describe('invalid input', () => {
    it('returns an error for each bad field', async () => {
      expect(await submit({ email: 'nope', message: '' })).toEqual({
        success: false,
        error: 'Check the highlighted fields.',
        fieldErrors: {
          email: 'Enter an email address, like you@example.com.',
          message: 'Tell us why you are writing.',
        },
      });
    });

    it('sends nothing', async () => {
      await submit({ email: 'nope' });

      expect(EmailService.sendContactMessage).not.toHaveBeenCalled();
    });
  });

  describe('filled honeypot', () => {
    // A bot is told it succeeded, so it has nothing to learn from.
    it('looks like a success to the sender', async () => {
      expect(await submit({ [CONTACT_HONEYPOT_FIELD]: 'http://spam.example' })).toEqual({ success: true });
    });

    it('sends nothing and counts nothing', async () => {
      await submit({ [CONTACT_HONEYPOT_FIELD]: 'http://spam.example' });

      expect([
        vi.mocked(EmailService.sendContactMessage).mock.calls.length,
        vi.mocked(RateLimiter.check).mock.calls.length,
      ]).toEqual([0, 0]);
    });
  });

  describe('rate-limited', () => {
    it('asks the visitor to wait', async () => {
      vi.mocked(RateLimiter.check).mockReturnValue({ allowed: false });

      expect(await submit()).toEqual({
        success: false,
        error: 'Too many messages from your connection. Please try again in a few minutes.',
      });
    });

    it('limits by the visitor IP', async () => {
      await submit();

      expect(RateLimiter.check).toHaveBeenCalledWith('203.0.113.7');
    });
  });

  describe('captcha failed', () => {
    it('refuses the message and sends nothing', async () => {
      vi.mocked(TurnstileService.verify).mockResolvedValue(false);

      expect({ result: await submit(), sent: vi.mocked(EmailService.sendContactMessage).mock.calls.length }).toEqual({
        result: {
          success: false,
          error: 'We could not confirm the message came from a person. Turn on JavaScript and try again.',
        },
        sent: 0,
      });
    });

    it('verifies the token with the visitor IP', async () => {
      await submit();

      expect(TurnstileService.verify).toHaveBeenCalledWith('token-from-widget', '203.0.113.7');
    });
  });

  // Nothing is stored for the owner to judge later, so an unverified message
  // is refused rather than kept flagged as an audit request would be.
  describe('no token (JavaScript off)', () => {
    it('is refused like a failed captcha', async () => {
      expect(await submit({ turnstileToken: '' })).toEqual({
        success: false,
        error: 'We could not confirm the message came from a person. Turn on JavaScript and try again.',
      });
    });

    it('sends nothing and never calls Cloudflare', async () => {
      await submit({ turnstileToken: '' });

      expect([
        vi.mocked(EmailService.sendContactMessage).mock.calls.length,
        vi.mocked(TurnstileService.verify).mock.calls.length,
      ]).toEqual([0, 0]);
    });
  });

  describe('success', () => {
    it('emails the owner the message, trimmed, without the token', async () => {
      await submit({ name: '  Pat Owner  ' });

      expect(vi.mocked(EmailService.sendContactMessage).mock.calls[0]?.[0]).toEqual({
        name: 'Pat Owner',
        email: 'pat@example.com',
        phone: '(919) 555-0100',
        message: 'Can you take on a site rebuild this winter?',
      });
    });

    it('reports success', async () => {
      expect(await submit()).toEqual({ success: true });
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

    it('logs the message itself through the Payload logger', async () => {
      await submit();

      expect(logger.error).toHaveBeenCalledWith(
        {
          err: expect.any(Error),
          message: {
            name: 'Pat Owner',
            email: 'pat@example.com',
            phone: '(919) 555-0100',
            message: 'Can you take on a site rebuild this winter?',
          },
        },
        'Contact message not sent'
      );
    });

    it('still answers when Payload is too broken to log', async () => {
      vi.mocked(getPayloadClient).mockRejectedValue(new Error('cannot connect'));

      expect(await submit()).toEqual({
        success: false,
        error: 'Something went wrong and your message was not sent.',
      });
    });
  });
});
