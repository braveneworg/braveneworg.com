import { headers } from 'next/headers';

import { AuditRequestsRepository } from '@/lib/repositories/AuditRequestsRepository';
import { getPayloadClient } from '@/lib/repositories/payload-client';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { EmailService } from '@/lib/services/EmailService';
import { RateLimiter } from '@/lib/services/RateLimiter';
import { TurnstileService } from '@/lib/services/TurnstileService';
import { AUDIT_FORM_IDLE, AUDIT_HONEYPOT_FIELD } from '@/lib/validation/audit-request';

import { submitAuditRequest } from './submit-audit-request';

vi.mock('@/lib/repositories/AuditRequestsRepository', () => ({ AuditRequestsRepository: { create: vi.fn() } }));
vi.mock('@/lib/repositories/payload-client', () => ({ getPayloadClient: vi.fn() }));
vi.mock('@/lib/services/AuditPaymentService', () => ({ AuditPaymentService: { price: vi.fn() } }));
vi.mock('@/lib/services/EmailService', () => ({
  EmailService: { sendOwnerNotification: vi.fn(), sendRequesterConfirmation: vi.fn() },
}));
vi.mock('@/lib/services/RateLimiter', () => ({ RateLimiter: { check: vi.fn() } }));
vi.mock('@/lib/services/TurnstileService', () => ({ TurnstileService: { verify: vi.fn() } }));

const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn() };

const FIELDS = {
  businessName: 'North Carolina Pro Services',
  websiteUrl: 'ncpsweb.com',
  contactName: 'Pat Owner',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  message: 'The site is slow on my phone.',
  [AUDIT_HONEYPOT_FIELD]: '',
  turnstileToken: 'token-from-widget',
  utm_source: 'google',
  referrer: 'https://google.com/',
};

const form = (overrides: Record<string, string> = {}): FormData => {
  const data = new FormData();
  Object.entries({ ...FIELDS, ...overrides }).forEach(([key, value]) => data.append(key, value));
  return data;
};

const submit = (overrides?: Record<string, string>): ReturnType<typeof submitAuditRequest> =>
  submitAuditRequest(AUDIT_FORM_IDLE, form(overrides));

describe('submitAuditRequest', () => {
  beforeEach(() => {
    vi.mocked(headers).mockResolvedValue(new Headers({ 'x-forwarded-for': '203.0.113.7' }));
    vi.mocked(getPayloadClient).mockResolvedValue({ logger } as unknown as Awaited<
      ReturnType<typeof getPayloadClient>
    >);
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
    vi.mocked(RateLimiter.check).mockReturnValue({ allowed: true });
    vi.mocked(TurnstileService.verify).mockResolvedValue(true);
    vi.mocked(AuditPaymentService.price).mockResolvedValue(250);
    vi.mocked(AuditRequestsRepository.create).mockImplementation(async (data) => ({
      id: 'a1',
      ...data,
      updatedAt: '',
      createdAt: '',
    }));
    vi.mocked(EmailService.sendOwnerNotification).mockResolvedValue(undefined);
    vi.mocked(EmailService.sendRequesterConfirmation).mockResolvedValue(undefined);
  });

  describe('invalid input', () => {
    it('returns an error for each bad field', async () => {
      expect(await submit({ email: 'nope', websiteUrl: '' })).toEqual({
        success: false,
        error: 'Check the highlighted fields.',
        fieldErrors: {
          email: 'Enter an email address, like you@example.com.',
          websiteUrl: 'Enter your website address.',
        },
      });
    });

    it('stores nothing', async () => {
      await submit({ email: 'nope' });

      expect(AuditRequestsRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('filled honeypot', () => {
    // A bot is told it succeeded, so it has nothing to learn from.
    it('looks like a success to the sender', async () => {
      expect(await submit({ [AUDIT_HONEYPOT_FIELD]: 'http://spam.example' })).toEqual({ success: true });
    });

    it('stores and sends nothing', async () => {
      await submit({ [AUDIT_HONEYPOT_FIELD]: 'http://spam.example' });

      expect([
        vi.mocked(AuditRequestsRepository.create).mock.calls.length,
        vi.mocked(EmailService.sendOwnerNotification).mock.calls.length,
        vi.mocked(RateLimiter.check).mock.calls.length,
      ]).toEqual([0, 0, 0]);
    });
  });

  describe('rate-limited', () => {
    it('asks the visitor to wait or call', async () => {
      vi.mocked(RateLimiter.check).mockReturnValue({ allowed: false });

      expect(await submit()).toEqual({
        success: false,
        error: 'Too many requests from your connection. Please try again in a few minutes, or call us.',
      });
    });

    it('limits by the visitor IP', async () => {
      await submit();

      expect(RateLimiter.check).toHaveBeenCalledWith('203.0.113.7');
    });
  });

  describe('captcha failed', () => {
    it('refuses the request and stores nothing', async () => {
      vi.mocked(TurnstileService.verify).mockResolvedValue(false);

      expect({ result: await submit(), stored: vi.mocked(AuditRequestsRepository.create).mock.calls.length }).toEqual({
        result: { success: false, error: 'We could not confirm the request came from a person. Please try again.' },
        stored: 0,
      });
    });

    it('verifies the token with the visitor IP', async () => {
      await submit();

      expect(TurnstileService.verify).toHaveBeenCalledWith('token-from-widget', '203.0.113.7');
    });
  });

  describe('no token (JavaScript off)', () => {
    it('is accepted, stored as new with a note that the captcha was not verified', async () => {
      expect({
        result: await submit({ turnstileToken: '' }),
        stored: vi.mocked(AuditRequestsRepository.create).mock.calls[0]?.[0],
      }).toMatchObject({
        result: { success: true },
        stored: { status: 'new', internalNote: 'captcha: not verified (no-JS submit)' },
      });
    });

    it('skips the Turnstile check', async () => {
      await submit({ turnstileToken: '' });

      expect(TurnstileService.verify).not.toHaveBeenCalled();
    });

    // Without a verified token anyone could have typed the address, so the
    // site never emails it: that would let a script send branded mail to
    // strangers. The owner still hears about the request, marked unverified.
    it('notifies the owner, marked unverified, and does not email the requester', async () => {
      await submit({ turnstileToken: '' });

      expect({
        owner: vi.mocked(EmailService.sendOwnerNotification).mock.calls[0]?.[1],
        requesterEmails: vi.mocked(EmailService.sendRequesterConfirmation).mock.calls.length,
      }).toEqual({ owner: { captchaVerified: false, amount: 250 }, requesterEmails: 0 });
    });
  });

  describe('success', () => {
    it('stores the request as new, normalised, with its source and a pay token', async () => {
      await submit();

      expect(vi.mocked(AuditRequestsRepository.create).mock.calls[0]?.[0]).toEqual({
        businessName: 'North Carolina Pro Services',
        websiteUrl: 'https://ncpsweb.com',
        contactName: 'Pat Owner',
        email: 'pat@example.com',
        phone: '(919) 555-0100',
        message: 'The site is slow on my phone.',
        source: { utm_source: 'google', referrer: 'https://google.com/' },
        payment: { payToken: expect.stringMatching(/^[a-f0-9]{64}$/) },
        status: 'new',
      });
    });

    it('issues a different pay token to every request', async () => {
      await submit();
      await submit();

      const [first, second] = vi
        .mocked(AuditRequestsRepository.create)
        .mock.calls.map(([data]) => data.payment?.payToken);

      expect(first).not.toBe(second);
    });

    it('sends both emails for a verified request, the owner told it was verified and the price', async () => {
      await submit();

      expect({
        owner: vi.mocked(EmailService.sendOwnerNotification).mock.calls[0],
        requester: vi.mocked(EmailService.sendRequesterConfirmation).mock.calls[0]?.[0].email,
      }).toMatchObject({
        owner: [{ email: 'pat@example.com' }, { captchaVerified: true, amount: 250 }],
        requester: 'pat@example.com',
      });
    });

    // Decision: the confirmation email is the way back to the payment once the tab is closed.
    it('gives the requester the pay link for the token it stored', async () => {
      await submit();

      const payToken = vi.mocked(AuditRequestsRepository.create).mock.calls[0]?.[0].payment?.payToken;

      expect(vi.mocked(EmailService.sendRequesterConfirmation).mock.calls[0]?.[1]).toEqual({
        payUrl: `https://www.braveneworg.com/audit/pay/${payToken}`,
        amount: 250,
      });
    });

    it('reports success with the pay token, for the pay button on the thank-you', async () => {
      const result = await submit();
      const payToken = vi.mocked(AuditRequestsRepository.create).mock.calls[0]?.[0].payment?.payToken;

      expect(result).toEqual({ success: true, payToken });
    });
  });

  describe('no price', () => {
    // A Website Audit service without a starting price is a misconfiguration
    // the owner must fix; storing a lead whose emails cannot name the fee
    // would be worse than the generic error, which still offers the phone.
    it('fails the request before storing it, and logs why', async () => {
      vi.mocked(AuditPaymentService.price).mockRejectedValue(
        new Error('The Website Audit service has no starting price')
      );

      expect({
        result: await submit(),
        stored: vi.mocked(AuditRequestsRepository.create).mock.calls.length,
        logged: logger.error.mock.calls[0]?.[1],
      }).toEqual({
        result: { success: false, error: 'Something went wrong. Please try again, or call us.' },
        stored: 0,
        logged: 'Audit request failed',
      });
    });
  });

  describe('email failure', () => {
    // The request is already stored and visible in the admin, so the visitor
    // is not asked to send it again.
    it('still reports success', async () => {
      vi.mocked(EmailService.sendOwnerNotification).mockRejectedValue(new Error('Resend: domain not verified'));

      expect(await submit()).toMatchObject({ success: true });
    });

    it('logs the failure through the Payload logger', async () => {
      vi.mocked(EmailService.sendOwnerNotification).mockRejectedValue(new Error('Resend: domain not verified'));

      await submit();

      expect(logger.error).toHaveBeenCalledWith(
        expect.objectContaining({ auditRequestId: 'a1' }),
        'Audit request stored, but an email failed'
      );
    });
  });

  describe('unexpected failure', () => {
    it('returns a generic error and logs the cause', async () => {
      vi.mocked(AuditRequestsRepository.create).mockRejectedValue(new Error('database unavailable'));

      expect({ result: await submit(), logged: logger.error.mock.calls[0]?.[1] }).toEqual({
        result: { success: false, error: 'Something went wrong. Please try again, or call us.' },
        logged: 'Audit request failed',
      });
    });

    it('still answers when Payload is too broken to log', async () => {
      vi.mocked(AuditRequestsRepository.create).mockRejectedValue(new Error('database unavailable'));
      vi.mocked(getPayloadClient).mockRejectedValue(new Error('cannot connect'));

      expect(await submit()).toEqual({ success: false, error: 'Something went wrong. Please try again, or call us.' });
    });
  });
});
