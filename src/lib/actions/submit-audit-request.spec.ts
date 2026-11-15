import { logLeadError, receiveSubmission } from '@/lib/lead-gate';
import { AuditRequestsRepository } from '@/lib/repositories/AuditRequestsRepository';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { EmailService } from '@/lib/services/EmailService';
import { PromoCodeService } from '@/lib/services/PromoCodeService';
import { AUDIT_FORM_IDLE, type AuditRequest } from '@/lib/validation/audit-request';

import { submitAuditRequest } from './submit-audit-request';

vi.mock('@/lib/lead-gate', () => ({ receiveSubmission: vi.fn(), logLeadError: vi.fn() }));
vi.mock('@/lib/repositories/AuditRequestsRepository', () => ({ AuditRequestsRepository: { create: vi.fn() } }));
vi.mock('@/lib/services/AuditPaymentService', () => ({ AuditPaymentService: { price: vi.fn() } }));
vi.mock('@/lib/services/EmailService', () => ({
  EmailService: { sendOwnerNotification: vi.fn(), sendRequesterConfirmation: vi.fn() },
}));
vi.mock('@/lib/services/PromoCodeService', () => ({ PromoCodeService: { quote: vi.fn() } }));

const QUOTE = { code: 'EAKWTMC', percent: 33, amount: 167.5 };

const REQUEST: AuditRequest = {
  businessName: 'North Carolina Pro Services',
  websiteUrl: 'https://ncpsweb.com',
  contactName: 'Pat Owner',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  message: 'The site is slow on my phone.',
  promoCode: undefined,
  turnstileToken: 'token-from-widget',
  utm_source: 'google',
  utm_medium: undefined,
  utm_campaign: undefined,
  utm_term: undefined,
  utm_content: undefined,
  referrer: 'https://google.com/',
};

const accepted = (verified = true, data: AuditRequest = REQUEST): void => {
  vi.mocked(receiveSubmission).mockResolvedValue({ kind: 'accepted', data, verified });
};

const submit = (): ReturnType<typeof submitAuditRequest> => submitAuditRequest(AUDIT_FORM_IDLE, new FormData());

describe('submitAuditRequest', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
    accepted();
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

  describe('gate', () => {
    // Policy: the owner keeps a no-JavaScript request, flagged; the gate is told so.
    it('keeps unverified requests and names the fields the form shows', async () => {
      await submit();

      expect(vi.mocked(receiveSubmission).mock.calls[0]?.[1]).toMatchObject({
        unverified: 'keep',
        fields: ['businessName', 'websiteUrl', 'contactName', 'email', 'phone', 'message', 'promoCode'],
        messages: {
          tooMany: 'Too many requests from your connection. Please try again in a few minutes, or call us.',
          notAPerson: 'We could not confirm the request came from a person. Please try again.',
        },
      });
    });

    it('returns the gate’s answer as is, storing nothing', async () => {
      const state = { success: false, error: 'Check the highlighted fields.', fieldErrors: { email: 'Nope.' } };
      vi.mocked(receiveSubmission).mockResolvedValue({ kind: 'answered', state });

      expect({ result: await submit(), stored: vi.mocked(AuditRequestsRepository.create).mock.calls.length }).toEqual({
        result: state,
        stored: 0,
      });
    });
  });

  describe('unverified (JavaScript off)', () => {
    beforeEach(() => {
      accepted(false);
    });

    it('is stored as new with a note that the captcha was not verified', async () => {
      expect({
        result: await submit(),
        stored: vi.mocked(AuditRequestsRepository.create).mock.calls[0]?.[0],
      }).toMatchObject({
        result: { success: true },
        stored: { status: 'new', internalNote: 'captcha: not verified (no-JS submit)' },
      });
    });

    // Without a verified token anyone could have typed the address, so the
    // site never emails it: that would let a script send branded mail to
    // strangers. The owner still hears about the request, marked unverified.
    it('notifies the owner, marked unverified, and does not email the requester', async () => {
      await submit();

      expect({
        owner: vi.mocked(EmailService.sendOwnerNotification).mock.calls[0]?.[1],
        requesterEmails: vi.mocked(EmailService.sendRequesterConfirmation).mock.calls.length,
      }).toEqual({ owner: { captchaVerified: false, amount: 250 }, requesterEmails: 0 });
    });
  });

  describe('verified', () => {
    it('stores the request as new, with its source and a pay token, without the token', async () => {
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

    it('sends both emails, the owner told it was verified and the price', async () => {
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

    it('reports success with the pay token and the price, for the thank-you', async () => {
      const result = await submit();
      const payToken = vi.mocked(AuditRequestsRepository.create).mock.calls[0]?.[0].payment?.payToken;

      expect(result).toEqual({ success: true, payToken, amount: 250 });
    });

    it('stores no promo group without a code, and asks for no quote', async () => {
      await submit();

      expect({
        promo: vi.mocked(AuditRequestsRepository.create).mock.calls[0]?.[0].promo,
        quoted: vi.mocked(PromoCodeService.quote).mock.calls.length,
      }).toEqual({ promo: undefined, quoted: 0 });
    });
  });

  describe('with a promo code', () => {
    beforeEach(() => {
      accepted(true, { ...REQUEST, promoCode: 'EAKWTMC' });
      vi.mocked(PromoCodeService.quote).mockResolvedValue(QUOTE);
    });

    // Decision: the redemption is the stored request. The percent is fixed
    // here, so the thank-you, the pay page and Checkout all charge the same.
    it('fixes the code, the percent and the discounted amount on the request', async () => {
      await submit();

      expect({
        asked: vi.mocked(PromoCodeService.quote).mock.calls[0],
        promo: vi.mocked(AuditRequestsRepository.create).mock.calls[0]?.[0].promo,
      }).toEqual({ asked: ['EAKWTMC', 250], promo: { code: 'EAKWTMC', percent: 33, amount: 167.5 } });
    });

    it('reports the discounted price for the thank-you', async () => {
      expect(await submit()).toMatchObject({ success: true, amount: 167.5 });
    });

    it('names the code and the discounted price in both emails', async () => {
      await submit();

      expect({
        owner: vi.mocked(EmailService.sendOwnerNotification).mock.calls[0]?.[1],
        requester: vi.mocked(EmailService.sendRequesterConfirmation).mock.calls[0]?.[1],
      }).toMatchObject({
        owner: { amount: 167.5, promo: { code: 'EAKWTMC', percent: 33 } },
        requester: { amount: 167.5, promo: { code: 'EAKWTMC', percent: 33 } },
      });
    });

    // A code switched off between Apply and submit is a field error, never a
    // silent full-price request the visitor did not agree to.
    it('refuses a code the service has no quote for, as a field error, storing nothing', async () => {
      vi.mocked(PromoCodeService.quote).mockResolvedValue(null);

      expect({ result: await submit(), stored: vi.mocked(AuditRequestsRepository.create).mock.calls.length }).toEqual({
        result: {
          success: false,
          error: 'Check the highlighted fields.',
          fieldErrors: { promoCode: 'That code is not valid.' },
        },
        stored: 0,
      });
    });
  });

  describe('no price', () => {
    // An audit price that cannot be charged is a misconfiguration
    // the owner must fix; storing a lead whose emails cannot name the fee
    // would be worse than the generic error, which still offers the phone.
    it('fails the request before storing it, and logs why', async () => {
      vi.mocked(AuditPaymentService.price).mockRejectedValue(
        new Error('The audit price in Pricing is not a whole number of dollars')
      );

      expect({
        result: await submit(),
        stored: vi.mocked(AuditRequestsRepository.create).mock.calls.length,
        logged: vi.mocked(logLeadError).mock.calls[0]?.[1],
      }).toEqual({
        result: { success: false, error: 'Something went wrong. Please try again, or call us.' },
        stored: 0,
        logged: 'Audit request failed',
      });
    });
  });

  describe('email failure', () => {
    beforeEach(() => {
      vi.mocked(EmailService.sendOwnerNotification).mockRejectedValue(new Error('Resend: domain not verified'));
    });

    // The request is already stored and visible in the admin, so the visitor
    // is not asked to send it again.
    it('still reports success', async () => {
      expect(await submit()).toMatchObject({ success: true });
    });

    it('logs the failure against the stored request', async () => {
      await submit();

      expect(logLeadError).toHaveBeenCalledWith(
        expect.objectContaining({ auditRequestId: 'a1' }),
        'Audit request stored, but an email failed'
      );
    });
  });

  describe('unexpected failure', () => {
    it('returns a generic error and logs the cause', async () => {
      vi.mocked(AuditRequestsRepository.create).mockRejectedValue(new Error('database unavailable'));

      expect({ result: await submit(), logged: vi.mocked(logLeadError).mock.calls[0] }).toEqual({
        result: { success: false, error: 'Something went wrong. Please try again, or call us.' },
        logged: [{ err: expect.any(Error) }, 'Audit request failed'],
      });
    });
  });
});
